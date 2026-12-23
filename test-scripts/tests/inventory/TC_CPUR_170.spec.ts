// TC_CPUR_170: Back-dated store transfer while Purchase BackDate BIlling = No   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings: Purchase BackDate BIlling (ddl4201) = No with app.setSetting, Stock
// Transfer = Yes, Multi Store = Yes with app.ensureSetting (all put back by the fixture). Second store QA_Store_2 (created
// when missing). Item QA_Item_GST12 (lib/testData ensureItem) with stock in Main Store (checked).
// QUESTION: the sheet's expected is "Product owner to confirm whether back-date rules apply; current behaviour: the transfer
// saves with yesterday's date" (UNVERIFIED; codekb transaction-flow.md 7h: a stock transfer skips the guard ladder). The
// current behaviour the sheet states is asserted: the transfer saves, and opened again it carries yesterday's date.
// Dates typed as dd-mm-yyyy with fixedDate (as accounting/TC_CACC_137); compared by their digits.
// Destructive: saves a store transfer of 1 piece and deletes it at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const STORE_2 = 'QA_Store_2';
const ITEM = 'QA_Item_GST12';
const DATE = 'input[id^="txtbillDate"]';
const digits = (s: string) => s.replace(/\D/g, '');
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Back-dated store transfer while Purchase BackDate BIlling = No → Store Transfer dated yesterday, Main Store → QA_Store_2, Manual, QA_Item_GST12 qty 1 → Save → saves with yesterday\'s date (current behaviour; product owner to confirm)',
  { tag: ['@TC_CPUR_170', '@p3', '@inventory', '@store-transfer', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_170', createsData: true });
  const yesterday = om.dayDash(-1);
  let no = '';
  let said = '';

  try {
    await test.step('Precondition: QA Billing General; Purchase BackDate BIlling = No; QA_Item_GST12 stock in Main Store', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await app.setSetting('Purchase BackDate BIlling = No');
      await ensureStore(app, STORE_2);
      await td.ensureItem(app, ITEM);
      const stock = await td.itemStock(app, ITEM);
      halt(app);
      expect(stock, `${ITEM} has stock to move 1 (Item List)`).toBeGreaterThanOrEqual(1);
    });

    await test.step("1. Open Stock Management > Store Transfer and click (+) (menu_tree.py names it 'Stock Transfer')", async () => {
      await newTransfer(app);
    });

    await test.step(`2. Set Date = yesterday (${yesterday})`, async () => {
      await app.click(DATE, { note: 'Date' });
      await app.press('Control+a', { target: DATE });
      await app.fill(DATE, yesterday, { fixedDate: true, note: `Date ${yesterday}` });
      await app.press('Enter', { target: DATE });
      await app.sleep(1.5);
      const shown = app.failed ? '' : await app.page.locator(DATE).first().inputValue().catch(() => '');
      await app.note(`Date box: ${shown}`);
      halt(app);
      expect(digits(shown), "the Date box keeps yesterday's date").toBe(digits(yesterday));
    });

    await test.step('3. From Main Store, To QA_Store_2 (the case text calls it Store-A), Stock Type Manual, QA_Item_GST12 qty 1', async () => {
      await transferHeader(app, 'Main Store', STORE_2, 'Manual');
      await transferItem(app, ITEM);
      await pur.cellAt(app, 0, 'quantity', 1);
    });

    await test.step('4. Click Save', async () => {
      no = (await app.readValue(CHALLAN, 'challan', { note: 'Challan No.' })).trim();
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'Save (F10)' });
      for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      await app.sleep(1);
      said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    });

    await test.step('5. Read any message', async () => {
      await app.note(`message: ${said}`);
      await app.screenshot('TC_CPUR_170');
      halt(app);
      expect(said, 'current behaviour: the transfer saves').toMatch(/Store Transferred Successfully/i);
      // opened again from the list: it carries yesterday's date
      await transferList(app);
      await app.dblclick(`xpath=${TR_ROW(no)}//div[@col-id="invoiceno"]`, { note: `Open transfer ${no}` });
      await app.sleep(3);
      const d = app.failed ? '' : await app.page.locator(DATE).first().inputValue().catch(() => '');
      halt(app);
      expect(digits(d), "the transfer is saved with yesterday's date").toBe(digits(yesterday));
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (no && /Store Transferred Successfully/i.test(said)) await deleteTransfer(app, no);
      await os.home(app);
    });
  }
});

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
