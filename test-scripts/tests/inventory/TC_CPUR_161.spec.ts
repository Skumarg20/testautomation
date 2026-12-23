// TC_CPUR_161: Store Transfer list opens from Stock Management and a new transfer gets an auto Challan No.   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Settings Stock Transfer (ddl4129) = Yes and Multi Store (ddl6006) = Yes with
// app.ensureSetting (put back by the fixture; knowledge base: Stock Transfer is No in the Billing General QA baseline).
// Test data: second store QA_Store_2 (the case text calls it Store-A), created in Master > Inventory > Store when missing.
// Screens: see the local steps at the end (the passed store-transfer flows).
// Destructive: no (the new transfer is discarded with Esc); the store QA_Store_2 is kept for the other store cases.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const COMPANY = 'QA Billing General';
const STORE_2 = 'QA_Store_2';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Store Transfer list opens from Stock Management and a new transfer gets an auto Challan No. → list opens without error → (+) → Challan No. already filled; From Store, To Store, Stock Type shown → Esc',
  { tag: ['@TC_CPUR_161', '@p2', '@inventory', '@store-transfer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_161', createsData: false });

  try {
    await test.step('Precondition: QA Billing General; Stock Transfer = Yes, Multi Store = Yes; second store QA_Store_2', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE_2);
    });

    await test.step('1. Open Stock Management > Store Transfer (the store transfer list opens)', async () => {
      const toasts = os.watchToasts(app);
      await transferList(app);
      await app.screenshot('TC_CPUR_161_list');
      const said = await toasts();
      halt(app);
      expect(await os.seen(app, 'Store Transfer List'), 'The Store Transfer list opens').toBe(true);
      expect(said, 'without error').not.toMatch(/error|went wrong|failed/i);
    });

    await test.step('2. Click Create (+)', async () => {
      await app.press('F2', { note: 'Create (+) / F2' });
      await app.waitText('Stock Type');
      await app.sleep(2.5);
    });

    await test.step('3. Read Challan No.', async () => {
      const no = (await app.readValue(CHALLAN, 'challan', { note: 'Challan No.' })).trim();
      halt(app);
      expect(no, 'The new transfer window shows Challan No. already filled (auto number)').not.toBe('');
    });

    await test.step('4. Read the From Store, To Store and Stock Type fields', async () => {
      await app.screenshot('TC_CPUR_161_new');
      for (const [sel, what] of [['#fromStore', 'From Store'], ['#toStore', 'To Store'], [STOCK_TYPE, 'Stock Type']]) {
        halt(app);
        expect(await app.page.locator(sel).first().isVisible().catch(() => false), `${what} field is shown`).toBe(true);
      }
      expect((await optionsOf(app, '#fromStore')).length, 'From Store offers stores').toBeGreaterThan(0);
      expect((await optionsOf(app, STOCK_TYPE)).length, 'Stock Type offers types').toBeGreaterThan(0);
    });

    await test.step('5. Press Esc and discard', async () => {
      await os.home(app);   // Esc + "close?" Yes: nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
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
