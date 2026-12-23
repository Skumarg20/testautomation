// TC_SALE_004: Multiple-barcode setting   (P2; scenario CR-04 of chemist-sale-bill.md)
// Source: test-cases/library/sales.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): items QA_Item_SALE_004A / _004B that share ONE fresh barcode, and
// QA_Item_SALE_004C with a barcode of its own (expected 3), each with a stocked batch bought from QA_SUPPLIER
// (lib/testData.buyBatch). The sheet's shared barcode 12345 would also match items other runs left, so a fresh number is used.
// Data notes: company QA Chemist (the sheet). The barcodes are typed in Item Master > Barcode (#txtBarcode, sales/TC_074) while
// Barcode Required is still 'Master wise' (the sheet's precondition), then the setting is switched to 'Multiple'.
// Destructive: creates three items and three purchase bills (test data); the sale bill is NOT saved. Barcode Management /
// Barcode Required are put back (step 12, and the fixture's teardown).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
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

const COMPANY = 'QA Chemist';

test('Multiple-barcode setting → Barcode Required = Multiple → scan a barcode two items share → the window lists both → pick one → row 1 is that item, default qty, its rate',
  { tag: ['@TC_SALE_004', '@p2', '@sales', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_004', createsData: true });
  const itemA = os.freshName('QA_Item_SALE_004A');
  const itemB = os.freshName('QA_Item_SALE_004B');
  const itemC = os.freshName('QA_Item_SALE_004C');
  const stamp = String(Date.now()).slice(-8);
  const shared = `9${stamp}`;          // one barcode on A and B
  const single = `8${stamp}`;          // only on C
  let orig = '';

  await test.step('1. Log in and open the company QA Chemist; wait for the dashboard ("Welcome To Marg Books")', async () => {
    await app.useCompany(COMPANY);
    await os.home(app);
    // test data: barcodes are typed on the item form only with Barcode Management = Yes and Barcode Required = Master wise
    await app.setSetting('Barcode Management = Yes');
    orig = (await cr.readSetting(app.page, 'Barcode Required')).value;
    await app.note(`Barcode Required before the test: ${orig}`);
    await app.setSetting('Barcode Required = Master wise');
    await createItem(app, itemA, { barcode: shared });
    await createItem(app, itemB, { barcode: shared });
    await createItem(app, itemC, { barcode: single });
    for (const [item, batch] of [[itemA, 'QA_B4A'], [itemB, 'QA_B4B'], [itemC, 'QA_B4C']]) {
      await td.buyBatch(app, { item, batch, mmyy: '1228', qty: 5, supplier: 'QA_SUPPLIER' });
    }
    await os.home(app);
  });

  await test.step('2-4. Click the gear icon (Control Room) > Configure and type "Barcode Required" in the Search box; in the "Barcode Required" drop-down choose "Multiple"; click Save and answer Yes to both confirmation pop-ups', async () => {
    await app.setSetting('Barcode Required = Multiple');
    await app.assertSetting('Barcode Required = Multiple');
  });

  await test.step('5. Press Alt+N to open a new Sale Bill; click the bill Date and press Enter (Cash Account fills in)', async () => {
    await openBill(app, 'Cash Account');
  });

  await test.step('6-7. Click the first Barcode cell of the item grid; type (or scan) the shared barcode and press Enter', async () => {
    await app.click(ROWCELL(0, 'tmp_barcode'), { note: 'First Barcode cell' });
    await app.sleep(1);
    await app.fill('#txt-tmp_barcode-0', shared, { note: `Scan ${shared} (on ${itemA} and ${itemB})` });
    await app.press('Enter', { target: '#txt-tmp_barcode-0' });
    await app.sleep(3);
  });

  await test.step('8. Look at the window that opens: it must list both items that carry this barcode', async () => {
    const win = (await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '';
    await app.screenshot('TC_SALE_004_window');
    expect(win, 'an item selection window opens (it does not silently pick one)').not.toBe('');
    expect(win, `the window lists ${itemA}`).toContain(itemA);
    expect(win, `the window lists ${itemB}`).toContain(itemB);
    expect(await app.page.locator(`xpath=//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="itemLinkID"][contains(.,"${itemA}") or contains(.,"${itemB}")]`).count(),
      'no item was put on row 1 before the user chose').toBe(0);
  });

  await test.step('9. Pick the first test item (sheet: QA_Item_GST12) with the arrow keys and press Enter', async () => {
    // the row is clicked, then Enter (as the arrow keys would select it)
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${itemA}"]`, { insideModal: true, note: `Row ${itemA}` });
    await app.press('Enter', { note: `Take ${itemA}` });
    await app.sleep(2);
    if (await os.seen(app, 'Closing Qty.')) await app.press('Enter', { note: 'Batch window: take the batch' });
    await app.sleep(2);
  });

  await test.step('10. Look at row 1 of the grid: Product, Qty and Rate', async () => {
    const row = await gridRow(app, 0);
    await app.note(`Row 1: ${JSON.stringify(row)}`);
    expect(row['#itemLinkID'] || col(row, /^product/i), 'row 1 Product is the chosen item').toContain(itemA);
    const qty = os.num(row['#unitToEnteredValue'] || row['#quantity'] || col(row, /^qty/i));
    expect(qty, 'row 1 has the default sale quantity (Control Room Default Qty, normally 1)').toBe(1);
    // QUESTION: the sheet says "its rate" without a figure; the batch bought by testData.buyBatch has Sale Rate A 70 only
    // when its Batch Details window showed, so only a positive rate is asserted here.
    expect(os.num(row['#salePurchaseRate'] || col(row, /^rate/i)), 'row 1 has the item rate').toBeGreaterThan(0);
    // expected 3: a barcode on ONE item only adds it directly, without the window
    await app.click(ROWCELL(1, 'tmp_barcode'), { note: 'Barcode cell of row 2' });
    await app.sleep(1);
    await app.fill('#txt-tmp_barcode-1', single, { note: `Scan ${single} (only on ${itemC})` });
    await app.press('Enter', { target: '#txt-tmp_barcode-1' });
    await app.sleep(3);
    const win = (await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '';
    expect(win.includes(itemC) && win.includes(itemA), 'no item selection window for a barcode of one item').toBe(false);
    if (await os.seen(app, 'Closing Qty.')) await app.press('Enter', { note: 'Batch window: take the batch' });
    await app.sleep(2);
    await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][contains(.,"${itemC}")]`, { note: `Row 2 is ${itemC}, added directly` });
  });

  await test.step('11. Press Esc to close the bill without saving and answer Yes to leave it', async () => {
    await os.home(app);
  });

  await test.step('12. Go back to Control Room > Barcode Required and set it back to the value noted before you started (Master wise); Save, Yes, Yes', async () => {
    if (orig) {
      await app.setSetting(`Barcode Required = ${orig}`);
      await app.assertSetting(`Barcode Required = ${orig}`);
    }
  });
});
