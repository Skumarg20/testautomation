// TC_CPUR_164: Expiry stock types (Only Expired / Near Expiry) appear only when expiry date is enabled   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Rule (codekb physical-stock-and-stock-transfer.md 6.2): Stock Type options manual, expiry, near expiry, excludedexpire, all;
// the expiry options need isExpiaryDate == 'T'.
// QUESTION: the sheet marks it UNVERIFIED where the item setting "Expiry Date" (isExpiaryDate) sits, so this script cannot turn
// it from No to Yes (sheet step 4). It uses the sheet's own precondition instead: "QA Billing General ... (also try QA Chemist,
// where expiry is on)" - expiry off = QA Billing General, expiry on = QA Chemist (a batch / expiry trade). Step 4 is the
// switch to QA Chemist. If QA Billing General turns out to have expiry on, step 2 fails (it never passes by mistake).
// Settings: Stock Transfer (ddl4129) = Yes in each company with app.ensureSetting (put back by the fixture).
// Option texts: "Manual" and "All Stock" (crawl, backend/knowledge/inventory.yaml); the expiry ones are matched by words
// (Only Expired / Near Expir* / Exclude Expir*) as the KB names them "Near Expired, Exclude Expired".
// Destructive: no (each new transfer is discarded with Esc).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const OFF_COMPANY = 'QA Billing General';
const ON_COMPANY = 'QA Chemist';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const norm = (xs: string[]) => xs.map((x) => x.trim().toLowerCase()).sort();

test('Expiry stock types appear only when expiry date is enabled → expiry off: Stock Type offers only Manual, All Stock → expiry on: Only Expired, Near Expiry (and Exclude Expiry) also offered',
  { tag: ['@TC_CPUR_164', '@p3', '@inventory', '@store-transfer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_164', createsData: false });

  try {
    await test.step(`1. With Expiry Date = No, open Stock Management > Store Transfer > (+)  [${OFF_COMPANY}]`, async () => {
      await app.useCompany(OFF_COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
      await newTransfer(app);
    });

    await test.step('2. Open the Stock Type list and note the options', async () => {
      await app.click(STOCK_TYPE, { note: 'Stock Type list' });
      const opts = await optionsOf(app, STOCK_TYPE);
      await app.note(`Stock Type (expiry off): ${JSON.stringify(opts)}`);
      await app.screenshot('TC_CPUR_164_off');
      halt(app);
      expect(norm(opts), 'Expiry off: only non-expiry types are offered (Manual, All Stock)').toEqual(norm(['Manual', 'All Stock']));
    });

    await test.step('3. Esc', async () => {
      await os.home(app);
    });

    await test.step(`4. Turn the Expiry Date setting to Yes (re-login if asked)  [this script: ${ON_COMPANY}, where expiry is on - see the QUESTION]`, async () => {
      await app.useCompany(ON_COMPANY);
      await app.ensureSetting('Stock Transfer = Yes');
    });

    await test.step('5. Open Store Transfer > (+) again', async () => {
      await newTransfer(app);
    });

    await test.step('6. Open Stock Type and note the options', async () => {
      await app.click(STOCK_TYPE, { note: 'Stock Type list' });
      const opts = await optionsOf(app, STOCK_TYPE);
      await app.note(`Stock Type (expiry on): ${JSON.stringify(opts)}`);
      await app.screenshot('TC_CPUR_164_on');
      halt(app);
      expect(opts.some((o) => /only\s*expired/i.test(o)), 'Expiry on: Only Expired is also offered').toBe(true);
      expect(opts.some((o) => /near\s*expir/i.test(o)), 'Expiry on: Near Expiry is also offered').toBe(true);
      expect(opts.some((o) => /exclude\s*expir/i.test(o)), 'Expiry on: Exclude Expiry is also offered').toBe(true);
      expect(opts.some((o) => /^manual$/i.test(o)) && opts.some((o) => /^all\s*stock$/i.test(o)), 'Manual and All Stock are still offered').toBe(true);
      await os.home(app);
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
