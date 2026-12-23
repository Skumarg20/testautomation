// TC_CPUR_162: To Store list never offers the store chosen as From Store   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings Stock Transfer = Yes, Multi Store = Yes with app.ensureSetting (put
// back by the fixture). Stores: Main Store and QA_Store_2 (created in Master > Inventory > Store when missing).
// Test data: item QA_Item_GST12 (lib/testData ensureItem) for the per-line check of step 4.
// Rules (codekb physical-stock-and-stock-transfer.md 6.2 / T1): the To Store list = all stores except the From Store; a line
// with the same from and to store raises 'Both store are same in this item ' (client error).
// QUESTION: whether a line has its own store column is not known (sheet step 4 says "If"). When the grid has a column whose
// header says Store, the line's store is set to the From Store and the message + no save are asserted; when it has none, the
// step logs that and asserts nothing more (the To Store check of step 3 is the case's main assertion).
// Destructive: no (the transfer is discarded with Esc).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const STORE_2 = 'QA_Store_2';
const ITEM = 'QA_Item_GST12';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("To Store list never offers the store chosen as From Store → (+), From Store = Main Store → To Store list has no Main Store → a line with the same store raises 'Both store are same in this item' and cannot be saved",
  { tag: ['@TC_CPUR_162', '@p2', '@inventory', '@store-transfer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_162', createsData: false });

  try {
    await test.step('Precondition: QA Billing General; Stock Transfer = Yes, Multi Store = Yes; stores Main Store and QA_Store_2', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE_2);
      await td.ensureItem(app, ITEM);
    });

    await test.step("1. Open Stock Management > Store Transfer and click (+) (menu_tree.py names it 'Stock Transfer')", async () => {
      await newTransfer(app);
    });

    await test.step('2. In From Store pick Main Store', async () => {
      await app.select('#fromStore', 'Main Store', { note: 'From Store Main Store' });
      await app.sleep(1.5);
    });

    await test.step('3. Open the To Store list and read all store names', async () => {
      await app.click('#toStore', { note: 'To Store list' });
      const to = await optionsOf(app, '#toStore');
      await app.note(`To Store offers: ${JSON.stringify(to)}`);
      await app.screenshot('TC_CPUR_162_to_store');
      halt(app);
      expect(to, 'the To Store list offers the other store').toContain(STORE_2);
      expect(to, 'Main Store is not offered in the To Store list').not.toContain('Main Store');
      await app.select('#toStore', STORE_2, { note: `To Store ${STORE_2}` });
      await app.select(STOCK_TYPE, 'Manual', { note: 'Stock Type Manual' });
      await app.press('Enter', { target: STOCK_TYPE, note: 'Stock Type: Enter to the grid' });
      await app.sleep(1.5);
    });

    await test.step('4. If an item row lets you choose a store per line, set it equal to the From Store and press Enter', async () => {
      await transferItem(app, ITEM);
      await pur.cellAt(app, 0, 'quantity', 1);
      const col = await lineStoreCol(app);
      await app.note(`per-line store column: ${col || '(none: the line has no store of its own)'}`);
      if (!col) return;
      const toasts = os.watchToasts(app);
      await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`, { note: 'Line 1: store' });
      await app.sleep(0.8);
      await app.fill(`#txt-${col}-0`, 'Main Store', { note: 'Line store = Main Store (the From Store)' });
      await app.press('Enter', { target: `#txt-${col}-0` });
      await app.sleep(2);
      await app.press('F10', { note: 'try to save' });
      await app.sleep(3);
      const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`;
      await app.note(`same store on the line: ${said}`);
      await app.screenshot('TC_CPUR_162_same_store');
      halt(app);
      expect(said, "A row with the same from and to store raises 'Both store are same in this item'").toMatch(/Both store are same in this item/i);
      expect(said, 'and cannot be saved').not.toMatch(/Store Transferred Successfully/i);
    });

    await test.step('5. Discard with Esc', async () => {
      await os.home(app);   // Esc + "close?" Yes: nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});

/** col-id of a grid column (not the header's From / To) whose header says Store ('' when there is none). */
async function lineStoreCol(app: App): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(() => {
    const h = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => /store/i.test((x.innerText || '').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }).catch(() => '');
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
