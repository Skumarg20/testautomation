// TC_CPUR_165: 'Default Billing Rate In Store Transfer' = Purchase Rate fills the transfer rate with the purchase rate   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings with app.ensureSetting (put back by the fixture): Default Billing
// Rate In Store Transfer (ddl4116) = Purchase Rate (options Cost / Extra+Cost / M.R.P. / Purchase Rate / A-Rate.. in
// backend/config/control_room.json), Stock Transfer = Yes, Multi Store = Yes, Item Opening = Yes (the opening prompt).
// Test data the script makes itself: the sheet's QA_Item_GST12 is shared by many cases and its rates are not 40 / 55, so a
// NEW item QA_Item_165_<time> is made with Purchase Rate 40 (#txtprate), Sale Rate 55 (#txtratea), M.R.P. 60 (#txtmrp; a
// sale rate above M.R.P. may be refused) and opening stock 5 in Main Store (the 'Do you want to add item Opening' prompt ->
// Yes -> Opening Qty #itemOpening, knowledge base 'Opening Stock (from Create Item)': TODO live). Second store QA_Store_2
// (created when missing).
// Expected values derived from that data: Rate = purchase rate 40.00 (not sale rate 55), Amount = 5 x 40 = 200.00.
// The Rate / Amount cells of line 1 are found by their column header text: TODO live.
// Destructive: creates an item with opening stock 5 (deleted at the end when the app allows it); the transfer is discarded.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const COMPANY = 'QA Billing General';
const STORE_2 = 'QA_Store_2';
const P_RATE = 40;
const S_RATE = 55;
const QTY = 5;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("'Default Billing Rate In Store Transfer' = Purchase Rate → item purchase rate 40, sale rate 55, stock 5 → Store Transfer Main Store → QA_Store_2, Manual, qty 5 → Rate 40.00 (not 55), Amount 200.00",
  { tag: ['@TC_CPUR_165', '@p2', '@inventory', '@store-transfer', '@rates'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_165', createsData: true });
  const item = os.freshName('QA_Item_165');
  let made = false;

  try {
    await test.step('Precondition: QA Billing General; Default Billing Rate In Store Transfer = Purchase Rate; item purchase rate 40, sale rate 55, stock 5 in Main Store (made now)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Default Billing Rate In Store Transfer = Purchase Rate');
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await app.ensureSetting('Item Opening = Yes');
      await ensureStore(app, STORE_2);
      await createRatedItem(app, item);
      made = true;
    });

    await test.step("1. Open Stock Management > Store Transfer and click (+) (menu_tree.py names it 'Stock Transfer')", async () => {
      await newTransfer(app);
    });

    await test.step('2. From Main Store, To QA_Store_2 (the case text calls it Store-A), Stock Type Manual', async () => {
      await transferHeader(app, 'Main Store', STORE_2, 'Manual');
    });

    await test.step(`3. Pick QA_Item_GST12 (this run: ${item}, see the data note)`, async () => {
      await transferItem(app, item);
    });

    await test.step('4. Enter Qty 5', async () => {
      await pur.cellAt(app, 0, 'quantity', QTY);
      await app.sleep(1.5);
    });

    await test.step('5. Read the Rate and Amount columns', async () => {
      const rate = os.num(await lineCell(app, /^rate$/i));
      const amount = os.num(await lineCell(app, /^amount$|^amt\.?$/i));
      await app.note(`line 1: Rate ${rate}, Amount ${amount}`);
      await app.screenshot('TC_CPUR_165');
      halt(app);
      expect(rate, 'Rate column shows 40.00 (purchase rate)').toBe(P_RATE);
      expect(rate, 'not the sale rate 55').not.toBe(S_RATE);
      expect(amount, 'Amount shows 200.00 (5 x 40)').toBe(QTY * P_RATE);
    });

    await test.step('6. Press Esc and discard', async () => {
      await os.home(app);   // Esc + "close?" Yes: nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (made) await deleteItemIfAllowed(app, item);
      await os.home(app);
    });
  }
});

/** Text of the line-1 cell whose column header matches `re` (the cell's box value while it is edited). */
async function lineCell(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const h = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => rx.test((x.innerText || '').trim()));
    if (!h) return '';
    const id = h.getAttribute('col-id');
    const cell = document.querySelector(`[role=row][row-index="0"] [col-id="${id}"]`) as HTMLElement | null;
    if (!cell) return '';
    const inp = cell.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || cell.innerText || '').trim();
  }, re.source).catch(() => '');
}

const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

/** Test data: a new item with Purchase Rate 40, Sale Rate 55, M.R.P. 60 and opening stock 5 in Main Store. */
async function createRatedItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by the company setting)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.fill('#txtmrp', 60, { note: 'M.R.P 60' });
  await app.fill('#txtprate', P_RATE, { note: `Purchase Rate ${P_RATE}` });
  await app.fill('#txtratea', S_RATE, { note: `Sale Rate ${S_RATE}` });
  await app.assertValue('#txtprate', P_RATE);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening stock' });
  await app.sleep(2);
  await app.fill('#itemOpening', QTY, { insideModal: true, note: `Opening Qty. ${QTY} (Store: the default, Main Store)` });
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'Save the opening' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.note(`TEST DATA: ${name} opening ${QTY}: ${await toasts()}`);
  await os.home(app);
  const stock = await stockOf(app, name);
  halt(app);
  expect(stock, `test data: ${name} has stock ${QTY}`).toBe(QTY);
}

/** Stock of `item` in the Item List (col-id Opening, as lib/purchaseSteps readItemStock). */
async function stockOf(app: App, item: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.readValue(`xpath=${ITEM_ROW(item)}//div[@col-id="Opening"]`, 'stk', { note: `Stock of ${item}` });
  await os.home(app);
  return os.num(v);
}

/** Clean-up: delete the item when the app allows it (an item with opening stock may be refused: then it stays). */
async function deleteItemIfAllowed(app: App, name: string): Promise<void> {
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ local steps (Store Transfer)
// Screens as the passed store-transfer flows (sales/TC_GARM_056 via inventory/TC_CPUR_163, purchase/TC_CPUR_143): Stock
// Management > Stock Transfer = openScreen('stock_transfer') -> 'Store Transfer List' -> F2; #fromStore / #toStore /
// select[id^="stockType"]; Challan No. [formcontrolname="entryNo"]; F10 -> 'Store Transferred Successfully'; open a row with a
// double click on its Challan No. (col-id invoiceno), Delete -> 'Are you sure you want to delete Store transfer?' -> Yes.
const STOCK_TYPE = 'select[id^="stockType"]';
const CHALLAN = '[formcontrolname="entryNo"]';
const TR_ROW = (no: string) => `//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="${no}"]]`;

/** Stock Management > Stock Transfer: the 'Store Transfer List'. */
async function transferList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('stock_transfer', { note: 'Stock Management > Store Transfer (list)' });
  await app.waitText('Store Transfer List');
  await app.sleep(2);
}

/** Store Transfer List -> Create (+) / F2: a new transfer. */
async function newTransfer(app: App): Promise<void> {
  await transferList(app);
  await app.press('F2', { note: 'Create (+) / F2: new transfer' });
  await app.waitText('Stock Type');
  await app.sleep(2.5);
}

/** From / To store and Stock Type, then Enter into the grid. */
async function transferHeader(app: App, from: string, to: string, type = 'Manual'): Promise<void> {
  await app.select('#fromStore', from, { note: `From Store ${from}` });
  await app.select('#toStore', to, { note: `To Store ${to}` });
  await app.select(STOCK_TYPE, type, { note: `Stock Type ${type}` });
  await app.press('Enter', { target: STOCK_TYPE, note: 'Stock Type: Enter to the grid' });
  await app.sleep(1.5);
}

/** Line 1: `item` from 'Select Item' (TODO live: non-batch company - no batch window). */
async function transferItem(app: App, item: string): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
}

/** Save the open transfer (F10); returns its Challan No. */
async function saveTransfer(app: App): Promise<string> {
  const no = await app.readValue(CHALLAN, 'challan', { note: 'Challan No.' });
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Store Transferred Successfully');
  await app.sleep(2);
  await os.home(app);
  return no.trim();
}

/** Test data: a saved Manual transfer of `qty` x `item` from `from` to `to`; returns its Challan No. */
async function makeTransfer(app: App, item: string, qty: number, from: string, to: string): Promise<string> {
  await newTransfer(app);
  await transferHeader(app, from, to);
  await transferItem(app, item);
  await pur.cellAt(app, 0, 'quantity', qty);
  return saveTransfer(app);
}

/** Store Transfer List -> open transfer `no` -> Delete -> Yes. `strict` = the case's own delete (no optional steps). */
async function deleteTransfer(app: App, no: string, strict = false): Promise<void> {
  const o = strict ? {} : { optional: true };
  await transferList(app);
  await app.dblclick(`xpath=${TR_ROW(no)}//div[@col-id="invoiceno"]`, { ...o, note: `Open transfer ${no}` });
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(.),"Delete")]', { ...o, note: 'Delete' });
  await app.waitText('Are you sure you want to delete Store transfer?', o);
  await app.click('#btnYes', { ...o, insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Options (shown text) of a select box. */
async function optionsOf(app: App, sel: string): Promise<string[]> {
  if (app.failed) return [];
  return app.page.locator(sel).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).filter(Boolean)).catch(() => [] as string[]);
}

/** Test data: store `name` in Master > Inventory Master > Store (/mstr/store), created when it is not there. */
async function ensureStore(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.goto('/mstr/store', { note: 'Master > Inventory Master > Store' });
  await app.waitText('Store');
  await app.sleep(2.5);
  if (await app.page.locator(`xpath=//div[@role="row"]//div[@col-id][normalize-space()="${name}"]`).count().catch(() => 0)) {
    await app.note(`TEST DATA: store ${name} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: store ${name} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create/F2: new store' });
  await app.sleep(2);
  await app.fill('#txtStoreName', name, { note: `Store Name ${name}` });
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: 'Save (F10)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  const said = await toasts();
  await app.note(`TEST DATA: store ${name}: ${said}`);
  if (!app.failed) expect(said, `test data: store ${name} is saved`).toMatch(/saved successfully/i);
  await os.home(app);
}
