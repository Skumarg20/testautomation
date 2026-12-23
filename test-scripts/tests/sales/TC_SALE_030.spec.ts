// TC_SALE_030: Multi-store wrong stock   (P2; scenario AJ-123 of manual-sale-purchase.md, group Stock effect)
// Source: test-cases/library/sales.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): item QA_Item_SALE_030_<time> (lib/testData.ensureItem) with
// stock ONLY in QA_Store_2 (one purchase bill of 5 from QA_SUPPLIER, store QA_Store_2), and the debtor QA_Party_SALE_030_<time>
// (Create/F2 in Select Party, os.createParty) in place of the shared QA_Party_Debtor.
// Data notes: company QA Computer Hardware (Multi Store = Yes, QA_Store_2; store picker and 'Are you sure you want to change
// Store ?' verified 19-Nov-2026 by sales/TC_CMAS_119). 'Stock Negative allowed' = No for the test (put back by the fixture).
// Destructive: creates an item, a party and a purchase bill (test data); the sale bill is NOT saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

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

const COMPANY = 'QA Computer Hardware';
const STORE_B = 'QA_Store_2';
const STOCK_B = 5;

/** Store field of the open bill: Space opens 'Select Store', the store is taken and the change confirmed with Yes. */
async function chooseStore(app: App, store: string): Promise<void> {
  await app.click('input[id^="txtStore"]', { note: 'Store field' });
  await app.press('Space', { note: 'Open the store picker' });
  await app.waitText('Select Store');
  await app.sleep(1);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${store}"]`, { insideModal: true, note: `Store ${store}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'change Store', note: "'Are you sure you want to change Store ?' Yes" });
  await app.sleep(2);
  await app.assertValue('input[id^="txtStore"]', store, { note: `Store is ${store}` });
}

/** Purchase > Bill > Create: QA_SUPPLIER, store `store`, `qty` of `item` at 50; saved. */
async function buyIntoStore(app: App, item: string, store: string, qty: number, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, 'QA_SUPPLIER');
  await pur.billHeader(app, inv);
  if (store !== 'Main Store') await chooseStore(app, store);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
  // QUESTION: a computer-hardware item may ask serial numbers in the purchase; the fresh item has none set
  await pur.itemLine(app, 0, item, qty, 0, 50, 80);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** The Stock (Opening) column of `item` in the open Select Item list. */
async function listStock(app: App, item: string): Promise<number> {
  const v = await app.page.locator(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="${item}"]]//div[@col-id="Opening"]`)
    .first().innerText().catch(() => '');
  await app.note(`Select Item: stock of ${item} = ${v || '(not read)'}`);
  return os.num(v);
}

/** Open Select Item on row `r` and search `item` (the list stays open). */
async function searchItem(app: App, r: number, item: string): Promise<void> {
  await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
}

test('Multi-store wrong stock → item stocked only in QA_Store_2 → bill in Main Store shows stock 0 and blocks / warns Qty 1 → in QA_Store_2 the real stock is offered',
  { tag: ['@TC_SALE_030', '@p2', '@sales', '@multistore'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_030', createsData: true });
  const item = os.freshName('QA_Item_SALE_030');
  const party = os.freshName('QA_Party_SALE_030');

  await test.step('1-2. Open Sale > Bill > Create (Alt+N); pick the test party in Select Party', async () => {
    await app.useCompany(COMPANY);
    await app.assertSetting('Multi Store = Yes');
    await app.setSetting('Stock Negative allowed = No');
    await td.ensureItem(app, item);
    await buyIntoStore(app, item, STORE_B, STOCK_B, os.freshName('QA-S030').slice(0, 16));
    await openBillNewParty(app, party);
  });

  await test.step("3. Check the Store field shows Main Store; if not, open the store picker, choose Main Store and answer Yes to 'Are you sure you want to change Store ?'", async () => {
    const now = await app.page.locator('input[id^="txtStore"]').first().inputValue().catch(() => '');
    if (now.trim() !== 'Main Store') await chooseStore(app, 'Main Store');
    await app.assertValue('input[id^="txtStore"]', 'Main Store');
  });

  await test.step('4-5. In the item grid open Select Item and type the item; read the Stock column of the item in the item list', async () => {
    await searchItem(app, 0, item);
    expect(await listStock(app, item), 'with Main Store selected the item list shows stock 0; QA_Store_2 stock is NOT offered as Main Store stock').toBe(0);
  });

  let said = '';
  await test.step('6-7. Press Enter to pick it; read the batch / stock window if it opens; type Qty 1 and press Enter; note any alert (negative stock / no stock)', async () => {
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
    const toasts = os.watchToasts(app);
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(3);
    if (await os.seen(app, 'Closing Qty.')) {
      const rows = await modalRows(app);
      await app.note(`Batch / stock window: ${JSON.stringify(rows)}`);
      for (const r of rows) expect.soft(os.num(col(r, /closing/i)), 'the batch window offers no QA_Store_2 stock in Main Store').toBeLessThanOrEqual(0);
      await app.press('Enter', { note: 'Take the highlighted row' });
      await app.sleep(2);
    }
    const q = await qtyBox(app, 0);
    if (await app.page.locator(`${q}:visible`).count()) {
      await app.press('Control+a', { target: q });
      await app.fill(q, 1, { note: 'Qty 1' });
      await app.press('Enter', { target: q });
      await app.sleep(2.5);
    }
    said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || ''}`.replace(/\s+/g, ' ');
    await app.note(`After Qty 1 in Main Store: ${said || '(nothing shown)'}`);
    await app.screenshot('TC_SALE_030_main_store');
    // QUESTION: the exact alert text for a 0-stock row is UNVERIFIED in the sheet; any stock / negative warning passes
    expect(said, 'billing Qty 1 from Main Store is blocked or warned as negative stock (CR 151 = No)').toMatch(/stock|negative/i);
    await app.press('Escape', { optional: true, ifText: 'tock', note: 'Close the alert' });
    await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'tock', note: 'Do not go negative (when asked)' });
    await app.sleep(1.5);
  });

  await test.step('8. Open the store picker, choose QA_Store_2, answer Yes, add the item again and read the stock shown', async () => {
    await chooseStore(app, STORE_B);
    const free = (await app.page.locator('#txt-itemLinkID-0:visible').count()) ? 0 : 1;
    await searchItem(app, free, item);
    expect(await listStock(app, item), `with QA_Store_2 selected the item shows its real stock (${STOCK_B})`).toBe(STOCK_B);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
    const toasts = os.watchToasts(app);
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(2);
    if (await os.seen(app, 'Closing Qty.')) await app.press('Enter', { note: 'Take the batch' });
    await qtyRate(app, free, 1);
    const after = await toasts();
    expect(after, 'in QA_Store_2 the row can be billed: no stock warning').not.toMatch(/negative|no stock|insufficient/i);
    await app.assertVisible(`xpath=//div[@row-index="${free}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: 'the row is on the bill' });
  });

  await test.step('9. Press Esc and close the bill without saving', async () => {
    // expected 4 (nothing is saved): the bill is never saved; F10 is not pressed
    await os.home(app);
  });
});
