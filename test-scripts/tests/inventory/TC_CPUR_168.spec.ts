// TC_CPUR_168: Delete a store transfer returns the stock to the From Store   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings Stock Transfer = Yes, Multi Store = Yes with app.ensureSetting (put
// back by the fixture). Second store QA_Store_2 (the case text calls it Store-A), created when missing.
// Test data the script makes itself: a store transfer of QA_Item_GST12 qty 5 Main Store -> QA_Store_2 (nothing sold from
// QA_Store_2 in between). The sheet's absolute figures (Main 20 -> 15, Store-A 0 -> 5) are derived from this run's own
// readings: M0 / A0 = the store-wise stock before the transfer; after it M0 - 5 / A0 + 5 (checked as the precondition);
// after the delete M0 / A0 again ("Main Store back to 20, Store-A back to 0").
// Store-wise stock is read where a store's own stock shows: the 'Select Item' list of a new (unsaved) Store Transfer with that
// store as From Store, column whose header says Stock / Closing / Balance: TODO live.
// Rule (codekb physical-stock-and-stock-transfer.md 7.4 T2; StockOpeningBalanceController DeleteStockTransfer ->
// dbo.deleteStockTransfer + RecalculateItemWise): delete reverses the quantities.
// Destructive: saves a store transfer and deletes it (the case itself).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const STORE_2 = 'QA_Store_2';
const ITEM = 'QA_Item_GST12';
const QTY = 5;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Delete a store transfer returns the stock to the From Store → transfer QA_Item_GST12 qty 5 Main Store → QA_Store_2 → Store Transfer list: Delete, Yes → transfer gone; Main Store and QA_Store_2 back to their stock before the transfer',
  { tag: ['@TC_CPUR_168', '@p2', '@inventory', '@store-transfer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_168', createsData: true });
  let m0 = NaN;
  let a0 = NaN;
  let no = '';
  let deleted = false;

  try {
    await test.step('Precondition: QA Billing General; store transfer of QA_Item_GST12 qty 5 Main Store -> QA_Store_2 (made now), nothing sold from QA_Store_2', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE_2);
      await td.ensureItem(app, ITEM);
      m0 = await storeStock(app, 'Main Store', STORE_2);
      a0 = await storeStock(app, STORE_2, 'Main Store');
      await app.note(`before the transfer: Main Store ${m0}, ${STORE_2} ${a0}`);
      halt(app);
      expect(m0, `Main Store has at least ${QTY} of ${ITEM}`).toBeGreaterThanOrEqual(QTY);
      no = await makeTransfer(app, ITEM, QTY, 'Main Store', STORE_2);
      const m1 = await storeStock(app, 'Main Store', STORE_2);
      const a1 = await storeStock(app, STORE_2, 'Main Store');
      await app.note(`after the transfer ${no}: Main Store ${m1}, ${STORE_2} ${a1}`);
      halt(app);
      expect(m1, 'precondition: Main Store fell by 5').toBe(m0 - QTY);
      expect(a1, 'precondition: QA_Store_2 rose by 5').toBe(a0 + QTY);
    });

    await test.step('1. Open Stock Management > Store Transfer list', async () => {
      await transferList(app);
    });

    await test.step('2. Select the transfer and click Delete', async () => {
      await app.dblclick(`xpath=${TR_ROW(no)}//div[@col-id="invoiceno"]`, { note: `Open transfer ${no}` });
      await app.sleep(3);
      await app.click('xpath=//button[contains(normalize-space(.),"Delete")]', { note: 'Delete' });
    });

    await test.step('3. Confirm with Yes', async () => {
      await app.waitText('Are you sure you want to delete Store transfer?');
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      deleted = true;
      await transferList(app);
      await app.screenshot('TC_CPUR_168_list');
      halt(app);
      expect(await app.page.locator(`xpath=${TR_ROW(no)}`).count(), 'The transfer leaves the list').toBe(0);
    });

    await test.step('4. Check store-wise stock of the item', async () => {
      const m2 = await storeStock(app, 'Main Store', STORE_2);
      const a2 = await storeStock(app, STORE_2, 'Main Store');
      await app.note(`after the delete: Main Store ${m2}, ${STORE_2} ${a2}`);
      halt(app);
      expect(m2, 'Main Store back to its stock before the transfer (sheet: back to 20)').toBe(m0);
      expect(a2, 'QA_Store_2 back to its stock before the transfer (sheet: back to 0)').toBe(a0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (no && !deleted) await deleteTransfer(app, no);
      await os.home(app);
    });
  }
});

/** Stock of ITEM in `store`: a new (unsaved) transfer From `store` To `other`, its 'Select Item' list, the stock column. */
async function storeStock(app: App, store: string, other: string): Promise<number> {
  await newTransfer(app);
  await transferHeader(app, store, other, 'Manual');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(3);
  const v = app.failed ? '' : await app.page.evaluate((name) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const h = ([...root.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => /stock|closing|balance/i.test((x.innerText || '').trim()));
    if (!h) return '';
    const id = h.getAttribute('col-id');
    const row = ([...root.querySelectorAll('[role=row][row-index]')] as HTMLElement[]).find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === name));
    const cell = row ? row.querySelector(`[col-id="${id}"]`) as HTMLElement | null : null;
    return cell ? (cell.innerText || '').trim() : '';
  }, ITEM).catch(() => '');
  await app.note(`${ITEM} stock in ${store}: ${v || '(not read)'}`);
  if (!app.failed) expect(v, `the stock of ${ITEM} in ${store} is read`).not.toBe('');
  await os.home(app);   // the transfer is not saved
  return os.num(v);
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
