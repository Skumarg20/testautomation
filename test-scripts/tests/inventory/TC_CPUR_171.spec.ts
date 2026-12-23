// TC_CPUR_171: Store transfer Challan No. is not reused after an earlier transfer is deleted   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings Stock Transfer = Yes, Multi Store = Yes with app.ensureSetting (put
// back by the fixture). Second store QA_Store_2 (created when missing). Item QA_Item_GST12 (lib/testData ensureItem) with at
// least 4 in stock (checked: 3 data transfers + the new one, 1 piece each).
// Test data the script makes itself: three transfers T1, T2, T3 (Main Store -> QA_Store_2, QA_Item_GST12 qty 1), then T2 is
// deleted - the sheet's "transfers with Challan No. 1, 2, 3; transfer 2 deleted". The sheet's numbers are derived: "a fresh
// number (4)" = the number after T3 (its trailing digits + 1), never T2's or T3's.
// QUESTION: the numbering rule after a delete is UNVERIFIED (sheet); the support complaint (challan no. picking back numbers)
// is the defect this case guards against.
// "Transfers 1 and 3 still exist unchanged": their list rows are found again and their row text equals the text read
// before the new transfer.
// Destructive: saves four transfers of 1 piece; all are deleted at the end (T2 by the case).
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
const tail = (no: string) => { const m = /(\d+)\s*$/.exec(no); return m ? parseInt(m[1], 10) : NaN; };

test('Store transfer Challan No. is not reused after an earlier transfer is deleted → transfers 1, 2, 3, transfer 2 deleted → new transfer takes a fresh number (after 3), not 2 or 3 → transfers 1 and 3 unchanged',
  { tag: ['@TC_CPUR_171', '@p3', '@inventory', '@store-transfer', '@numbering'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_171', createsData: true });
  const made: string[] = [];
  let t1 = '';
  let t2 = '';
  let t3 = '';
  let t4 = '';
  let row1 = '';
  let row3 = '';

  try {
    await test.step('Precondition: QA Billing General; store transfers with Challan No. 1, 2, 3 (made now); transfer 2 deleted', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE_2);
      await td.ensureItem(app, ITEM);
      const stock = await td.itemStock(app, ITEM);
      halt(app);
      expect(stock, `${ITEM} has at least 4 in stock`).toBeGreaterThanOrEqual(4);
      t1 = await makeTransfer(app, ITEM, 1, 'Main Store', STORE_2); made.push(t1);
      t2 = await makeTransfer(app, ITEM, 1, 'Main Store', STORE_2); made.push(t2);
      t3 = await makeTransfer(app, ITEM, 1, 'Main Store', STORE_2); made.push(t3);
      await app.note(`TEST DATA: transfers ${t1}, ${t2}, ${t3}`);
      halt(app);
      expect(tail(t2), 'test data: transfer 2 follows transfer 1').toBe(tail(t1) + 1);
      expect(tail(t3), 'test data: transfer 3 follows transfer 2').toBe(tail(t2) + 1);
      await deleteTransfer(app, t2, true);
      made.splice(made.indexOf(t2), 1);
      await transferList(app);
      row1 = await rowText(app, t1);
      row3 = await rowText(app, t3);
      halt(app);
      expect(await app.page.locator(`xpath=${TR_ROW(t2)}`).count(), 'test data: transfer 2 is deleted').toBe(0);
      expect(row1, 'transfer 1 is listed').not.toBe('');
      expect(row3, 'transfer 3 is listed').not.toBe('');
    });

    await test.step("1. Open Stock Management > Store Transfer and click (+) (menu_tree.py names it 'Stock Transfer')", async () => {
      await newTransfer(app);
    });

    await test.step('2. Read the auto Challan No.', async () => {
      t4 = (await app.readValue(CHALLAN, 'challan', { note: 'Challan No.' })).trim();
      await app.note(`new Challan No.: ${t4} (T2 ${t2}, T3 ${t3})`);
      halt(app);
      expect(t4, 'not the deleted transfer 2 number').not.toBe(t2);
      expect(t4, 'not transfer 3 number').not.toBe(t3);
      expect(tail(t4), 'The new transfer takes a fresh number (the one after transfer 3)').toBe(tail(t3) + 1);
    });

    await test.step('3. Fill From Main Store, To QA_Store_2 (the case text calls it Store-A), Manual, QA_Item_GST12 qty 1', async () => {
      await transferHeader(app, 'Main Store', STORE_2, 'Manual');
      await transferItem(app, ITEM);
      await pur.cellAt(app, 0, 'quantity', 1);
    });

    await test.step('4. Save', async () => {
      const no = await saveTransfer(app);
      made.push(no);
      halt(app);
      expect(no, 'saved with the number it showed').toBe(t4);
    });

    await test.step('5. Open the list and check transfers 1 and 3', async () => {
      await transferList(app);
      const r1 = await rowText(app, t1);
      const r3 = await rowText(app, t3);
      await app.screenshot('TC_CPUR_171');
      halt(app);
      expect(r1, 'Transfer 1 still exists unchanged').toBe(row1);
      expect(r3, 'Transfer 3 still exists unchanged').toBe(row3);
      expect(await app.page.locator(`xpath=${TR_ROW(t4)}`).count(), 'the new transfer is listed').toBeGreaterThan(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const no of made) await deleteTransfer(app, no);
      await os.home(app);
    });
  }
});

/** Text of the list row of transfer `no` ('' when it is not listed). */
async function rowText(app: App, no: string): Promise<string> {
  if (app.failed) return '';
  return ((await app.page.locator(`xpath=${TR_ROW(no)}`).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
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
