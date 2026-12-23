// TC_SALE_125: Check Lot Rate Calculations   (P2; scenario SC-090 of manual-sale-purchase.md)
// Source: test-cases/library/sales.yaml (old robot steps: Lot Rate window ids only) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared QA_Item_GST12, checked only the R and S rows
// (R as 454.55) and switched Free Quantity off at the end.
// Test data the script makes itself (fresh names per run): item QA_Item_SALE_125_<time> (Sale Rate 100, M.R.P. 100) and the
// debtor QA_Party_SALE_125_<time> (os.createParty) in place of QA_Party_Debtor.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General, any non-chemist trade"). Setting
// 'Lot Rate Calculation' = F7 Key for the test (put back by the fixture). Expected figures are the sheet's (doc example Qty 5,
// Rate 100: Q 1 -> 500, % 10 -> 450, S 10 + 1 -> 500, R 10 + 1 -> 454.54, Scheme Disc. 45.46).
// Destructive: creates an item and a party; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---------------------------------------------------------------- local sale-bill helpers (no lib helper reads the bill grid by its headers)
// Selectors: lib/outstandingSteps.ts (Alt+N, Select Party, Select Item, F10, home), gst/TC_GST_026 (passed: Tax Info
// 'CGST' + next div, 'Invoice Value : 112.00', batch window 'Closing Qty.'), sales/TC_CHEM_061 (chemist bill: date, Cash
// Account, Barcode cell, #txt-unitToEnteredValue-0), masters/TC_CMAS_063 + lib/testData.ts (Create Item).
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

/** Header text -> cell text of row `r` of a grid (the bill grid, or the top open window's grid when `inModal`). */
async function gridRow(app: App, r: number, inModal = false): Promise<Record<string, string>> {
  return app.page.evaluate(({ r, inModal }) => {
    const root = inModal
      ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length).pop()
      : document.body;
    if (!root) return {};
    const head: Record<string, string> = {};
    root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!inModal && h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, string> = {};
    root.querySelectorAll(`[role=row][row-index="${r}"]`).forEach((row) => {
      if (!inModal && row.closest('ngb-modal-window')) return;
      row.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const v = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        out[head[id] || id] = v;
        out['#' + id] = v;
      });
    });
    return out;
  }, { r, inModal });
}

/** Every row of the top open window's grid (header text -> cell text). */
async function modalRows(app: App): Promise<Record<string, string>[]> {
  const out: Record<string, string>[] = [];
  for (let r = 0; r < 30; r++) {
    const row = await gridRow(app, r, true);
    if (!Object.keys(row).length) break;
    out.push(row);
  }
  return out;
}

/** The value of the first header matching `re` ('' when there is none). */
function col(row: Record<string, string>, re: RegExp): string {
  const k = Object.keys(row).find((h) => re.test(h));
  return k ? row[k] : '';
}

/** Invoice Value of the open bill (footer 'Invoice Value : 1,120.00'). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  return os.num(t.replace(/^[^:]*:/, ''));
}

/** A figure of the Tax Info / Discount Info panels: the div after the div whose text is `label` (as TC_GST_026);
 *  null when the label is not on the screen. */
async function infoValue(app: App, label: string): Promise<number | null> {
  const loc = app.page.locator(`xpath=(//div[normalize-space()="${label}"]/following-sibling::div[1])[1]`);
  if (!(await loc.count().catch(() => 0))) return null;
  return os.num(await loc.innerText().catch(() => ''));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Quantity box of row `r`: chemist / batch grids use 'unitToEnteredValue', the others 'quantity'. */
async function qtyBox(app: App, r: number): Promise<string> {
  for (const id of [`#txt-unitToEnteredValue-${r}`, `#txt-quantity-${r}`]) {
    if (await app.page.locator(`${id}:visible`).count().catch(() => 0)) return id;
  }
  return `#txt-quantity-${r}`;
}

/** Row `r`: open Select Item, search `item`, take it; the batch window (when it opens) takes the row `batch` (or the first). */
async function pickItemRow(app: App, r: number, item: string, batch?: string): Promise<void> {
  if (!(await app.page.locator(`#txt-itemLinkID-${r}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on row ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    if (batch) {
      await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
    }
    await app.press('Enter', { note: batch ? `Take batch ${batch}` : 'Batch window: take the highlighted batch' });
    await app.sleep(2);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Row `r`: quantity `qty` (Enter); `rate`: the Rate typed over (Enter), else kept (Enter). */
async function qtyRate(app: App, r: number, qty: number, rate?: number): Promise<void> {
  const q = await qtyBox(app, r);
  if (!(await app.page.locator(`${q}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Qty cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  // a stock alert on a new item (no stock in this company) is answered and the line goes on
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  if (await app.page.locator(`#txt-free-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-free-${r}`, note: 'Free: as the app filled it' });
    await app.sleep(1.5);
  }
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${r}` });
    await app.fill(`#txt-salePurchaseRate-${r}`, rate, { note: `Rate ${rate}` });
  }
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: rate !== undefined ? `Rate ${rate}` : 'Rate as offered' });
  await app.sleep(1.5);
}

/** Leave the line (the next row's Product cell) so the totals are worked out. */
async function leaveLine(app: App, next: number): Promise<void> {
  await app.click(ROWCELL(next, 'itemLinkID'), { optional: true, note: `Row ${next + 1}: totals are worked out` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty row' });
  await app.sleep(1);
}

/** New sale bill (Alt+N) for `party` (picked in Select Party; Cash Account: the date is accepted with Enter). */
async function openBill(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(4);
  if (party === 'Cash Account' && !(await os.seen(app, 'Select Party'))) {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill date (closes the preferences popup)' });
    await app.press('Enter', { note: 'Accept today; Cash Account fills in' });
    await app.sleep(2);
  } else {
    await app.waitText('Select Party');
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** In an open Select Party window: create the debtor `party` (Create/F2) and take it (os.createParty), or take it. */
async function openBillNewParty(app: App, party: string): Promise<void> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/**
 * Master > Item (Alt+I) > Create/F2: a NEW item `name` (Unit PCS, the first HSN, a tax category matching `tax`, Company
 * Others, no opening stock), with M.R.P. / Sale Rate / deal typed when given. Steps of lib/testData.ensureItem.
 * Returns the tax category the form shows.
 */
async function createItem(app: App, name: string, o: { tax?: RegExp; mrp?: number; rate?: number; deal?: [number, number]; barcode?: string; unit2?: [string, number] } = {}): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  if (o.unit2) {
    // Unit-2 and its conversion (1 Unit-2 = n PCS), as purchase/TC_CPUR_050 (verified 19-Nov-2026)
    await app.click('#secUnit', { note: 'Unit-2' });
    await app.fill('#secUnit', o.unit2[0], { note: `Unit-2 ${o.unit2[0]}` });
    await app.press('Enter');
    await app.click('#txtunitConversion', { note: 'Conversion' });
    await app.press('Control+a');
    await app.fill('#txtunitConversion', o.unit2[1], { note: `1 ${o.unit2[0]} = ${o.unit2[1]} PCS` });
    await app.assertValue('#txtunitConversion', o.unit2[1]);
  }
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  if (o.tax) {
    // the row of the wanted rate (typing the name key by key picked another category live, TC_CMAS_063)
    const src = o.tax.source.replace(/\\/g, '');
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][contains(normalize-space(),"${src}")])[1]`, { insideModal: true, optional: true, note: `Tax category with ${src}` });
  }
  await app.press('Enter', { note: 'Take the tax category' });
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'taxCategory', { note: 'Tax category chosen' });
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  if (o.mrp !== undefined) await app.fill('#txtmrp', o.mrp, { note: `M.R.P. ${o.mrp}` });
  if (o.rate !== undefined) await app.fill('#txtratea', o.rate, { note: `Sale Rate ${o.rate}` });
  if (o.deal) {
    // deal boxes of the item form as the old AI script of TC_SALE_100 named them (#txtFree = deal qty, #txtScheme = free)
    await app.fill('#txtFree', o.deal[0], { note: `Deal ${o.deal[0]}` });
    await app.fill('#txtScheme', o.deal[1], { note: `+ ${o.deal[1]} free` });
  }
  if (o.barcode) {
    // Barcode box of the item form (Barcode Management = Yes; sales/TC_074)
    await app.fill('#txtBarcode', o.barcode, { note: `Barcode ${o.barcode}` });
    await app.press('Tab', { target: '#txtBarcode' });
    await app.sleep(1);
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return tax;
}

/** Master > Item (Alt+I): search `name` and open its Edit (pencil): 'Modify Item' (steps of sales/TC_074). */
async function editItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input#searchItems', name, { note: `Search ${name}` });
  await app.sleep(3);
  const cellX = `//div[@role="row"]//div[@col-id="Product" and normalize-space()="${name}"]`;
  await app.click(`xpath=${cellX}`, { note: `Select the ${name} row` });
  await app.click(`xpath=//div[@role="row"][@row-index=${cellX}/ancestor::div[@role="row"][1]/@row-index]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', name, { note: `The form is ${name}` });
}

/** F10 Update of the open Modify Item form; returns the toasts seen. */
async function saveItem(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('#btnSave', { note: 'F10 Update' });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirmation (when asked): Yes' });
  await app.sleep(2);
  const said = await toasts();
  await app.note(`Item save said: ${said || '(no toast read)'}`);
  await os.home(app);
  return said;
}
// ---------------------------------------------------------------- end of the local helpers

const RATE = 100;
const QTY = 5;

/**
 * F7 on the Rate of row `r`: the Lot Rate window; S.Type `type`, value `v1` (+ `v2`), confirmed with Enter.
 * QUESTION: the window's ids (#LOTRateinput = S.Type, #LOTRateinput1 / #LOTRateinput2 = values) come from the old AI script and
 * were never seen live; the S.Type options are chosen by the sheet's letters (Q, %, S, R).
 */
async function lotRate(app: App, r: number, type: string, v1: number, v2?: number): Promise<void> {
  await app.click(ROWCELL(r, 'salePurchaseRate'), { optional: true, note: `Rate cell of row ${r + 1}` });
  await app.sleep(1);
  await app.press('F7', { target: `#txt-salePurchaseRate-${r}`, note: 'F7: Lot Rate' });
  await app.waitText('Lot Rate');
  await app.sleep(1);
  await app.select('#LOTRateinput', type, { insideModal: true, note: `S.Type ${type}` });
  await app.press('Control+a', { target: '#LOTRateinput1' });
  await app.fill('#LOTRateinput1', v1, { insideModal: true, note: `Value ${v1}` });
  await app.press('Enter', { target: '#LOTRateinput1' });
  if (v2 !== undefined) {
    await app.press('Control+a', { target: '#LOTRateinput2' });
    await app.fill('#LOTRateinput2', v2, { insideModal: true, note: `+ ${v2}` });
    await app.press('Enter', { target: '#LOTRateinput2' });
  }
  await app.sleep(2);
  await app.press('Enter', { optional: true, ifText: 'Lot Rate', note: 'Confirm the Lot Rate window' });
  await app.sleep(1.5);
  await app.assertNotVisible('#LOTRateinput1', { note: 'the Lot Rate window is closed' });
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: 'Leave the rate' });
  await leaveLine(app, r + 1);
}

/** Row `r`: the item, Qty 5, Rate 100. */
async function line(app: App, r: number, item: string): Promise<void> {
  await pickItemRow(app, r, item);
  const q = await qtyBox(app, r);
  await app.press('Control+a', { target: q });
  await app.fill(q, QTY, { note: `Qty ${QTY}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  await app.press('Enter', { target: `#txt-free-${r}`, optional: true, note: 'Free: none' });
  await app.sleep(1);
  await app.assertValue(`#txt-salePurchaseRate-${r}`, RATE, { note: `Rate ${RATE}` });
}

async function amountOf(app: App, r: number): Promise<{ amount: number; scheme: number }> {
  const row = await gridRow(app, r);
  const out = { amount: os.num(row['#DisplayAmount'] || row['#tmp_amount'] || row['#amount'] || col(row, /^amount/i)), scheme: os.num(col(row, /scheme/i)) };
  await app.note(`Row ${r + 1}: ${JSON.stringify(out)}; ${JSON.stringify(row)}`);
  return out;
}

test('Check Lot Rate Calculations → Qty 5, Rate 100 → F7 Lot Rate: Q 1 = 500, % 10 = 450, S 10 + 1 = 500, R 10 + 1 = 454.54 (Scheme Disc. 45.46); F7 does nothing when Lot Rate Calculation is off',
  { tag: ['@TC_SALE_125', '@p2', '@sales', '@lotrate'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_125', createsData: true });
  const item = os.freshName('QA_Item_SALE_125');
  const party = os.freshName('QA_Party_SALE_125');

  await test.step('1. Open Sale > Bill > Create, party (sheet: QA_Party_Debtor)', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Lot Rate Calculation = F7 Key');
    await createItem(app, item, { mrp: RATE, rate: RATE });
    await openBillNewParty(app, party);
  });

  await test.step('2. Add the item, Qty 5, Rate 100', async () => {
    await line(app, 0, item);
  });

  await test.step('3-4. Press F7 on the row: the Lot Rate window opens; choose S.Type Q (Quantity), value 1, confirm; read Amount', async () => {
    await lotRate(app, 0, 'Q', 1);
    expect.soft((await amountOf(app, 0)).amount, 'Q 1 -> Amount 500').toBe(500);
  });

  let r: { amount: number; scheme: number }[] = [];
  await test.step('5-6. Add new rows with S.Type % value 10, S.Type S value 10 + 1, S.Type R value 10 + 1; read Amount of each row and Scheme Disc. in Discount Info', async () => {
    await line(app, 1, item);
    await lotRate(app, 1, '%', 10);
    await line(app, 2, item);
    await lotRate(app, 2, 'S', 10, 1);
    await line(app, 3, item);
    await lotRate(app, 3, 'R', 10, 1);
    r = [await amountOf(app, 1), await amountOf(app, 2), await amountOf(app, 3)];
    const info = await infoValue(app, 'Scheme Disc.');
    await app.note(`Discount Info Scheme Disc.: ${info}`);
    await app.screenshot('TC_SALE_125_rows');
    expect.soft(r[0].amount, '% 10 -> 450').toBe(450);
    expect.soft(r[1].amount, 'S 10 + 1 -> 500').toBe(500);
    // QUESTION: the sheet / doc say 454.54 (100/11 x 10 x 5 cut to 2 dp); the code note in the refs rounds the lot value, which
    // gives 454.55 (the old AI script expected 454.55). The sheet's figures are asserted.
    expect.soft(r[2].amount, 'R 10 + 1 -> 454.54 (100/11 x 10 x 5)').toBe(454.54);
    const rScheme = r[2].scheme || (info ?? 0);
    expect.soft(rScheme, 'Scheme Disc. of the R row = 500 - 454.54 = 45.46').toBe(45.46);
  });

  await test.step('7. Press Esc and close without saving', async () => {
    await os.home(app);
  });

  await test.step("(expected 3) With 'Lot Rate Calculation' off, F7 does not open the window", async () => {
    // QUESTION: the option text of 'off' (code value '3') is not recorded; 'No' is assumed
    await app.setSetting('Lot Rate Calculation = No');
    await openBill(app, party);
    await line(app, 0, item);
    await app.press('F7', { target: '#txt-salePurchaseRate-0', note: 'F7 on the rate' });
    await app.sleep(2);
    expect(await os.seen(app, 'Lot Rate'), 'F7 does not open the Lot Rate window').toBe(false);
    await os.home(app);
  });
});
