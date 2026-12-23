// TC_SALE_318: If multi-unit is enable first focus will move to unit 2 column after that unit1 column (Control Room Base Work this)
//   (P2; scenario SC-018 of manual-sale-purchase.md)
// Source: test-cases/library/sales.yaml (old robot steps: setting labels only) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it ran in QA Grocery on the shared QA_Item_GST12 and did not read
// where the cursor stands.
// Test data the script makes itself (fresh names per run): item QA_Item_SALE_318_<time> with two units (Unit 1st PCS, Unit-2 BOX,
// 1 BOX = 10 PCS: the item steps verified by purchase/TC_CPUR_050) and Sale Rate 100; the debtor QA_Party_SALE_318_<time>
// (os.createParty) in place of QA_Party_Debtor.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General, any non-chemist trade"). 'Multi Unit
// Required In Sale' = Yes, then No (put back by the fixture and in step 6).
// Destructive: creates an item and a party; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';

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
const CONV = 10;
const LABEL = 'Multi Unit Required In Sale';

/** The grid column the keyboard focus is in: its col-id and header text. */
async function focusCol(app: App): Promise<{ id: string; head: string }> {
  return app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const m = /^txt-(.+)-\d+$/.exec(a?.id || '');
    const id = m ? m[1] : (a?.closest('[col-id]')?.getAttribute('col-id') || a?.id || '');
    const h = [...document.querySelectorAll(`.ag-header-cell[col-id="${id}"]`)].find((x) => !x.closest('ngb-modal-window')) as HTMLElement | undefined;
    return { id, head: (h?.innerText || '').replace(/\s+/g, ' ').trim() };
  });
}

/** Header texts of the bill grid. */
async function heads(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => `${h.getAttribute('col-id')}=${((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`));
}

test('Multi unit on: the cursor goes first to the PCS column, then BOX; 5 PCS + 1 BOX = 15 PCS → multi unit off: one Qty column, no unit columns',
  { tag: ['@TC_SALE_318', '@p2', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_318', createsData: true });
  const item = os.freshName('QA_Item_SALE_318');
  const party = os.freshName('QA_Party_SALE_318');
  let orig = '';
  let first = { id: '', head: '' };

  await test.step('1. Sale > Bill > Create, party (sheet: QA_Party_Debtor)', async () => {
    await app.useCompany(os.COMPANY);
    orig = (await cr.readSetting(app.page, LABEL)).value;
    await app.setSetting(`${LABEL} = Yes`);
    await createItem(app, item, { mrp: RATE, rate: RATE, unit2: ['BOX', CONV] });
    await openBillNewParty(app, party);
  });

  await test.step('2-3. Add the item and press Enter; note which quantity column the cursor lands on first', async () => {
    await pickItemRow(app, 0, item);
    await app.sleep(1);
    first = await focusCol(app);
    await app.note(`First quantity column: ${JSON.stringify(first)}; grid: ${(await heads(app)).join(' | ')}`);
    // QUESTION: the sheet calls PCS "Unit 2" and BOX "Unit 1" (its item: Unit1 BOX, Unit2 PCS, 1 BOX = 10 PCS), while the verified
    // item steps make PCS the 1st unit and BOX Unit-2 (1 BOX = 10 PCS). The sheet's own figures (5 then 1 = 15 PCS) need PCS first,
    // so the order is asserted by the unit names.
    expect(first.head, 'multi unit on: the cursor goes first to the PCS quantity column').toMatch(/PCS/i);
  });

  let second = { id: '', head: '' };
  await test.step('4. Type 5 and press Enter; note the next column', async () => {
    await app.press('Control+a', { target: `#txt-${first.id}-0` });
    await app.fill(`#txt-${first.id}-0`, 5, { note: 'PCS 5' });
    await app.press('Enter', { target: `#txt-${first.id}-0` });
    await app.sleep(1.5);
    second = await focusCol(app);
    await app.note(`Next column: ${JSON.stringify(second)}`);
    expect(second.head, 'then to the BOX quantity column').toMatch(/BOX/i);
  });

  await test.step('5. Type 1 and press Enter; read the total qty and amount', async () => {
    await app.press('Control+a', { target: `#txt-${second.id}-0` });
    await app.fill(`#txt-${second.id}-0`, 1, { note: 'BOX 1' });
    await app.press('Enter', { target: `#txt-${second.id}-0` });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate as offered' });
    await leaveLine(app, 1);
    const row = await gridRow(app, 0);
    await app.note(`Row 1: ${JSON.stringify(row)}`);
    const qty = os.num(row['#quantity'] || col(row, /^(qty|total qty)/i));
    const rate = os.num(row['#salePurchaseRate'] || col(row, /^rate/i));
    const amount = os.num(row['#DisplayAmount'] || row['#tmp_amount'] || row['#amount'] || col(row, /^amount/i));
    expect.soft(qty, 'Qty = 1 BOX + 5 PCS = 15 PCS').toBe(CONV + 5);
    // QUESTION: "the amount follows the unit rate" gives no figure: the rate is per PCS (15 x rate) or per BOX (1.5 x rate)
    expect.soft([round2(rate * (CONV + 5)), round2(rate * (CONV + 5) / CONV)], 'the amount follows the unit rate').toContain(amount);
  });

  await test.step("6. Esc without saving; set 'Multi Unit Required In Sale' = No, repeat and note the cursor; restore", async () => {
    await os.home(app);
    await app.setSetting(`${LABEL} = No`);
    await openBill(app, party);
    await pickItemRow(app, 0, item);
    await app.sleep(1);
    const now = await focusCol(app);
    const h = await heads(app);
    await app.note(`Multi unit off: cursor ${JSON.stringify(now)}; grid ${h.join(' | ')}`);
    expect.soft(h.filter((x) => /BOX|Unit-?2/i.test(x)), 'multi unit off: no unit columns').toEqual([]);
    expect.soft(now.id, 'multi unit off: the cursor is in the one Qty column').toMatch(/quantity|unitToEnteredValue/);
    await os.home(app);
    if (orig) await app.setSetting(`${LABEL} = ${orig}`);
  });
});
