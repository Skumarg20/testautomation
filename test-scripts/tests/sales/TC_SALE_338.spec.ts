// TC_SALE_338: Odd paise DIFF cases (5% on 0.50 and 250.10)   (P2; scenario SI-08 of sales-invoice.md)
// Source: test-cases/library/sales.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Garment bill flow (empty Barcode cell -> Select Item -> variant list -> qty window #txt-qty-0 -> F10) as sales/TC_GARM_060
// (passed, verified 19-Nov-2026).
// Test data: the debtor QA_Party_SALE_338_<time> is made by the script (Create/F2 in Select Party, os.createParty) in place of
// QA_Party_Debtor. The item is the QA Garment set-up item QA_Shirt, variant Blue/L (barcode 11110003), which the sheet names;
// nothing on it is changed and no bill is saved.
// Data notes: company QA Garment (the sheet). 'Calculation Type in Sale' = Exclusive for the test (put back by the fixture).
// Open decision D5 (half-up vs half-even): the sheet says record the rounding and do not mark Pass/Fail on the paise digit, so the
// checks below are the ones the sheet states as rules (line amount, CGST = SGST = half of 5% of the base to 3 dp, no IGST,
// Invoice Value = base + CGST + SGST, nothing saved); the 2-dp total tax is only recorded.
// Destructive: creates a party; no bill is saved.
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

const COMPANY = 'QA Garment';
const ITEM = 'QA_Shirt';

/** The amount of a footer tax row ('CGST Output' / 'SGST Output' / 'IGST Output') of the open bill; null when there is none. */
async function taxRow(app: App, label: string): Promise<number | null> {
  const v = await app.page.evaluate((label) => {
    const row = [...document.querySelectorAll('[role=row]')].find((r) => !r.closest('ngb-modal-window') && ((r as HTMLElement).innerText || '').includes(label));
    if (!row) return null;
    const nums = ((row as HTMLElement).innerText || '').replace(/,/g, '').match(/-?\d+\.\d+/g);
    return nums ? nums[nums.length - 1] : null;
  }, label);
  if (v !== null) return parseFloat(v);
  return infoValue(app, label.split(' ')[0]);
}

/** The col-id of the qty window column whose header is `head`. */
async function qtyWindowCol(app: App, head: string): Promise<string> {
  return app.page.evaluate((head) => {
    const m = document.querySelectorAll('ngb-modal-window')[0];
    const h = [...(m?.querySelectorAll('.ag-header-cell[col-id]') || [])].find((x) => ((x as HTMLElement).innerText || '').trim() === head);
    return h?.getAttribute('col-id') || '';
  }, head);
}

/** Steps 2-6 / 9-10: new bill for the party, QA_Shirt Blue/L, qty window Qty 1, Sale Rate `rate`, Disc % 0, F10. Returns the bill no. */
async function lineAtRate(app: App, party: string, rate: number, create: boolean): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create/F2' });
  await app.waitText('Invoice Value');
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { optional: true, unlessText: 'Select Party', note: 'Open Select Party' });
  await app.waitText('Select Party');
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. of the open bill' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell' });
  await app.press('Enter', { note: 'Enter on the empty Barcode cell' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${ITEM}"]`);
  await app.press('Enter', { note: `Enter on ${ITEM} opens its variant list` });
  await app.waitText('Show All Parameter');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="BarCode" and contains(.,"11110003")]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Blue/L (11110003)' });
  await app.press('Enter', { note: 'Enter opens the qty window' });
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.fill('#txt-qty-0', 1, { note: 'Qty 1' });
  await app.press('Enter');
  await app.press('Escape', { optional: true, ifText: 'Show All Parameter', note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1);
  const rateCol = await qtyWindowCol(app, 'Sale Rate');
  const discCol = await qtyWindowCol(app, 'Disc %');
  await app.click(`xpath=(//ngb-modal-window)[1]//div[@row-index="0"]//div[@col-id="${rateCol}"]`, { insideModal: true, note: 'Sale Rate cell' });
  await app.press('Control+a', { target: `#txt-${rateCol}-0` });
  await app.fill(`#txt-${rateCol}-0`, rate, { insideModal: true, note: `Sale Rate ${rate}` });
  await app.press('Enter', { target: `#txt-${rateCol}-0` });
  if (discCol) {
    await app.click(`xpath=(//ngb-modal-window)[1]//div[@row-index="0"]//div[@col-id="${discCol}"]`, { insideModal: true, optional: true, note: 'Disc % cell' });
    await app.press('Control+a', { target: `#txt-${discCol}-0`, optional: true });
    await app.fill(`#txt-${discCol}-0`, 0, { insideModal: true, optional: true, note: 'Disc % 0' });
    await app.press('Enter', { target: `#txt-${discCol}-0`, optional: true });
  }
  await app.press('F10', { note: 'F10 commits the line' });
  await app.sleep(2);
  await app.assertVisible(`xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="${ITEM}"]]`, { note: `Line 1 is ${ITEM}` });
  return no;
}

/** Step 7 / 11: grid Amount, CGST Output, SGST Output, Invoice Value; the sheet's rules on them. */
async function readAndCheck(app: App, rate: number, tag: string): Promise<void> {
  const row = await gridRow(app, 0);
  const amount = os.num(row['#DisplayAmount'] || row['#tmp_amount'] || col(row, /^amount/i));
  const cgst = await taxRow(app, 'CGST Output');
  const sgst = await taxRow(app, 'SGST Output');
  const igst = await taxRow(app, 'IGST Output');
  const total = await invoiceValue(app);
  const exact = (rate * 0.05) / 2;
  await app.note(`${tag}: amount ${amount}, CGST ${cgst}, SGST ${sgst}, IGST ${igst}, Invoice Value ${total}; exact half-tax ${exact}; `
    + `total tax shown ${round2((cgst ?? 0) + (sgst ?? 0))} (half-up ${Math.round(rate * 5) / 100}, the DIFF is open decision D5)`);
  await app.screenshot(`TC_SALE_338_${tag}`);
  expect.soft(amount, `${tag}: line amount ${rate.toFixed(3)}`).toBeCloseTo(rate, 3);
  expect.soft(cgst, `${tag}: CGST and SGST shown are equal`).toBe(sgst);
  expect.soft(Math.abs((cgst ?? -1) - exact), `${tag}: CGST is half of 5% of the base (${exact}) to 3 decimals`).toBeLessThanOrEqual(0.0005 + 1e-9);
  expect.soft(igst ?? 0, `${tag}: no IGST row for this intra-state party`).toBe(0);
  expect.soft(total, `${tag}: Invoice Value = base + CGST + SGST as shown`).toBeCloseTo(amount + (cgst ?? 0) + (sgst ?? 0), 3);
}

test('Odd paise DIFF cases (5% on 0.50 and 250.10) → QA_Shirt Blue/L at 0.50 and at 250.10 → CGST = SGST = half of 5% to 3 dp, Invoice Value = base + taxes, rounding recorded, nothing saved',
  { tag: ['@TC_SALE_338', '@p2', '@sales', '@rounding'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_338', createsData: true });
  const party = os.freshName('QA_Party_SALE_338');
  let no = '';

  await test.step('1. Log in and open the company QA Garment', async () => {
    await app.useCompany(COMPANY);
    await app.setSetting('Calculation Type in Sale #1 = Exclusive');
  });

  await test.step('2-6. Open Sale > Bill and press Create/F2; Party Name: the test party, Enter; Enter on the empty Barcode cell, pick QA_Shirt; variant Blue/L (11110003); qty window Qty 1, Sale Rate 0.50, Disc % 0, F10', async () => {
    no = await lineAtRate(app, party, 0.5, true);
  });

  await test.step('7. Read the grid Amount and the footer rows CGST Output / SGST Output (Amount column) and the Invoice Value; note them', async () => {
    await readAndCheck(app, 0.5, 'rate_0.50');
  });

  await test.step('8. Press Esc and close the bill without saving (answer No / discard if asked)', async () => {
    await os.home(app);
  });

  await test.step('9-10. Open Sale > Bill > Create/F2 again, the party, same item QA_Shirt Blue/L; qty window Qty 1, Sale Rate 250.10, Disc % 0, F10', async () => {
    await lineAtRate(app, party, 250.1, false);
  });

  await test.step('11. Read the grid Amount, CGST Output, SGST Output and Invoice Value; note them', async () => {
    await readAndCheck(app, 250.1, 'rate_250.10');
  });

  await test.step('12. Press Esc and close without saving (do not press F10 / End on the bill)', async () => {
    await os.home(app);
    // expected 6: no bill is saved - the next new bill still gets the number the first bill showed
    await app.openScreen('sale_bill', { note: 'Sale > Bill > Create/F2' });
    await app.waitText('Invoice Value');
    expect(await app.page.locator('[formcontrolname="entryNo"]').inputValue().catch(() => ''), 'no bill is saved: the bill number was not used').toBe(no);
    await os.home(app);
  });
});
