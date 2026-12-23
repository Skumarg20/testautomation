// TC_SALE_080: Real Time Stock Calculation Check After Load Prescription and Last Bill Record etc.   (P2; scenario SC-046)
// Source: test-cases/library/sales.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): item QA_Item_SALE_080_<time> (lib/testData.ensureItem) with one
// stocked batch QA_B_080 (50, lib/testData.buyBatch); a saved prescription of the patient with the item Qty 2 (F7 Save As
// Prescription on a bill, the sheet's precondition) and a saved sale bill of the patient with the item Qty 2 (the "last bill").
// Data notes: company QA Chemist (the sheet). The sheet's patient QA_PAT_A is not made by any proven step; the patient list's
// 'CASH Patient' (picked live by sales/TC_CHEM_061) is used, and the prescription / last bill are the ones this run saves.
// 'Prescription Master' = Yes for the test (put back by the fixture).
// Destructive: creates an item, a purchase bill, a prescription and a sale bill; the sale bill is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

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

const COMPANY = 'QA Chemist';
const PATIENT = 'CASH Patient';
const QTY = 2;

/** Patient Name of the open bill: Space opens PATIENT LIST, the patient is clicked (sales/TC_CHEM_061). */
async function pickPatient(app: App): Promise<void> {
  await app.click('[formcontrolname="PatientName"]', { note: 'Patient Name' });
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText(PATIENT, { insideModal: true, note: `Patient ${PATIENT}` });
  await app.sleep(2);
}

/** Stock of `item` in the Select Item list opened on row `r` (the list is closed again). */
async function listStock(app: App, r: number, item: string): Promise<number> {
  await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.page.locator(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="${item}"]]//div[@col-id="Opening"]`)
    .first().innerText().catch(() => '');
  await app.note(`Select Item: stock of ${item} = ${v || '(not read)'}`);
  await app.press('Escape', { note: 'Close the item list' });
  await app.sleep(1.5);
  return os.num(v);
}

/** Number of item rows on the bill (rows whose Product cell has `item`). */
async function rowsWith(app: App, item: string): Promise<number> {
  return app.page.locator(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)]//div[@col-id="itemLinkID"][contains(.,"${item}")]`).count();
}

test('Real Time Stock Calculation Check After Load Prescription and Last Bill Record etc. → shown stock drops by the loaded qty at once → back after the row is deleted / the bill is closed unsaved',
  { tag: ['@TC_SALE_080', '@p2', '@sales', '@prescription'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_080', createsData: true });
  const item = os.freshName('QA_Item_SALE_080');
  let lastBill = '';
  let base = 0;

  await test.step('1. Open Sale > Bill > Create, party Cash Account, patient (sheet: QA_PAT_A)', async () => {
    await app.useCompany(COMPANY);
    await app.setSetting('Prescription Master = Yes');
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: 'QA_B_080', mmyy: '1228', qty: 50, supplier: 'QA_SUPPLIER' });
    // precondition: a previous saved sale bill of the patient (last bill record), Qty 2
    await openBill(app, 'Cash Account');
    await pickPatient(app);
    await pickItemRow(app, 0, item);
    await qtyRate(app, 0, QTY);
    lastBill = await app.readValue('[formcontrolname="entryNo"]', 'lastBill', { note: 'Last bill no.' });
    await os.saveBill(app);
    // precondition: a saved prescription of the patient with the item, Qty 2 (F7 Save As Prescription)
    await openBill(app, 'Cash Account');
    await pickPatient(app);
    await pickItemRow(app, 0, item);
    await qtyRate(app, 0, QTY);
    await app.press('F7', { note: 'F7 Save As Prescription' });
    await app.waitText('Prescription Record Saved Successfully');
    await os.home(app);
    // the case's bill
    await openBill(app, 'Cash Account');
    await pickPatient(app);
  });

  await test.step('2. Note the stock shown for the item in the item list (e.g. 50)', async () => {
    base = await listStock(app, 0, item);
    expect(base, 'stock after the precondition bill: 50 bought - 2 billed').toBe(50 - QTY);
  });

  await test.step("3. Press F8 (Load Prescription) and load the patient's prescription", async () => {
    await app.press('F8', { note: 'F8 Load Prescription' });
    await app.sleep(3);
    // QUESTION: the prescription list's layout is not recorded; the newest row (the one this run saved) is taken with Enter
    await app.press('Enter', { optional: true, insideModal: true, note: 'Load the prescription' });
    await app.sleep(3);
    await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Batch window (when it opens): take the batch' });
    await app.sleep(2);
    expect(await rowsWith(app, item), 'the prescription row is loaded on the bill').toBeGreaterThan(0);
  });

  await test.step('4. Open the item list / batch window and read the stock of the item', async () => {
    const n = await rowsWith(app, item);
    expect(await listStock(app, n, item), 'after loading the prescription the shown stock drops at once by the loaded qty (50 -> 48)').toBe(base - QTY);
  });

  await test.step('5. Delete the loaded row and read the stock again', async () => {
    // QUESTION: the row-delete key of the bill grid is not recorded; Delete on the row's Product cell is used
    await app.click(ROWCELL(0, 'itemLinkID'), { note: 'Row 1' });
    await app.press('Escape', { optional: true, ifText: 'Select Item' });
    await app.press('Delete', { note: 'Delete the loaded row' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm the delete (when asked)' });
    await app.sleep(2);
    expect(await rowsWith(app, item), 'the loaded row is gone').toBe(0);
    expect(await listStock(app, 0, item), 'after deleting the row the stock goes back to 50').toBe(base);
  });

  await test.step("6. Load the patient's last bill record and read the stock again", async () => {
    // QUESTION: the name / key of the 'last bill record' action on the chemist sale bill is UNVERIFIED in the sheet; a visible
    // button or link with 'Last Bill' in its text is clicked.
    await app.click('xpath=//*[self::button or self::a or self::span][contains(normalize-space(.),"Last Bill")][not(ancestor::ngb-modal-window)]', { note: 'Last bill record' });
    await app.sleep(3);
    await app.press('Enter', { optional: true, insideModal: true, ifText: lastBill, note: `Load bill ${lastBill}` });
    await app.sleep(3);
    const n = await rowsWith(app, item);
    expect(n, 'the last bill record is loaded').toBeGreaterThan(0);
    expect(await listStock(app, n, item), 'loading the last bill record also lowers the shown stock by the loaded qty').toBe(base - QTY);
  });

  await test.step('7. Press Esc and close without saving; open a new bill and read the stock', async () => {
    await os.home(app);
    await openBill(app, 'Cash Account');
    const s = await listStock(app, 0, item);
    expect(s, 'after closing without saving the stock is 50 again (hold released)').toBe(base);
    expect(s, 'stock is never negative').toBeGreaterThanOrEqual(0);
    await os.home(app);
  });

  await app.cleanup(async () => {
    if (lastBill) await os.deleteBill(app, lastBill);
    await os.home(app);
  });
});
