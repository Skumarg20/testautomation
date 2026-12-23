// TC_CPUR_151: Modify and delete a Stock Receive entry move stock back   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Setting Stock Recieve (ddl515) = Yes with app.ensureSetting (put back by the
// fixture).
// Test data the script makes itself (preconditions 3-4): a Stock Receive from QA_Supplier (created when missing,
// lib/testData pickOrCreateSupplier) of QA_Item_GST12 (lib/testData ensureItem) qty 5 at rate 50, Invoice No.
// QA151-<time>; S = the item's stock after that save (Item List stock column, lib/testData itemStock), and S0 the stock
// before it. Expected values are derived: after modify S - 2; after delete S - 5 (= S0, the value before the receive).
// Screens: Stock Receive by Alt+U as inventory/TC_CPUR_150/153 (passed: Select Party, Start Manual Entry, Invoice No.
// entryNo, item line); grid and save as lib/purchaseSteps (pickItem, cell, savePurchaseBill); list Purchase > Stock Receive
// (side menu, lib/purchaseSteps purchaseMenu); row modify icon = the row's 'edit' button, Delete = the row's three dots >
// Delete as lib/purchaseSteps deleteListRow. Messages from careportal:298381#2.
// Destructive: saves a Stock Receive and deletes it (the case itself); the clean-up deletes it if a step failed before.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const ITEM = 'QA_Item_GST12';
const SUPPLIER = 'QA_Supplier';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const ROW = (inv: string) => `xpath=${pur.listRow(inv)}`;

test('Modify and delete a Stock Receive entry move stock back → Stock Receive QA_Item_GST12 qty 5 (stock S) → modify qty 3 → "Stock Receive updated successfully", stock S - 2 → delete, Yes → "Record deleted successfully", gone from the list, stock S - 5',
  { tag: ['@TC_CPUR_151', '@p2', '@inventory', '@stock-receive'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_151', createsData: true });
  const inv = os.freshName('QA151').replace('_', '-');
  let s0: number | null = null;
  let s: number | null = null;
  let saved = false;
  let deleted = false;

  try {
    await test.step('Precondition: QA Billing General, Stock Recieve = Yes; a Stock Receive from QA_Supplier of QA_Item_GST12 qty 5 (made now); note the item stock S', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Recieve = Yes');
      await td.ensureItem(app, ITEM);
      s0 = await td.itemStock(app, ITEM);
      halt(app);
      expect(s0, 'the item stock is read in the Item List').not.toBeNull();
      await stockReceive(app, inv, 5);
      saved = true;
      s = await td.itemStock(app, ITEM);
      halt(app);
      expect(s, 'S: the receive of 5 added 5 to the stock').toBe((s0 as number) + 5);
    });

    await test.step("1. Open Purchase > Stock Receive (the 'Stock Receive List' window opens)", async () => {
      await pur.purchaseMenu(app, 'Stock Receive');
      await app.waitText('Stock Receive List');
      await app.sleep(2);
      await app.assertVisible(ROW(inv), { note: `entry ${inv} is in the list` });
    });

    await test.step('2. Click the modify icon on the entry', async () => {
      await app.click(`${ROW(inv)}//button[contains(@class,"edit")]`, { note: 'Modify icon' });
      await app.sleep(4);
      await app.assertValue('input[id^="txtentryNo"]', inv, { note: `entry ${inv} is open` });
    });

    await test.step('3. Change Qty from 5 to 3', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
      await pur.cell(app, 'quantity', 3);
    });

    await test.step('4. Click Save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let i = 0; i < 24 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      const said = await toasts();
      await app.note(`modify: ${said}`);
      halt(app);
      expect(said, "After modify: 'Stock Receive updated successfully'").toMatch(/Stock Receive updated successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('5. Note the stock of QA_Item_GST12', async () => {
      const now = await td.itemStock(app, ITEM);
      halt(app);
      expect(now, 'After modify: stock = S - 2').toBe((s as number) - 2);
    });

    await test.step('6. In the list click the Delete icon on the same entry', async () => {
      await pur.purchaseMenu(app, 'Stock Receive');
      await app.waitText('Stock Receive List');
      await app.sleep(2);
      await app.click(`${ROW(inv)}//div[@col-id="tmp_LedgerName"]`, { note: `Row ${inv}` });
      await app.click(`${ROW(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
      await app.sleep(1.5);
    });

    await test.step("7. On 'Are you sure you want to delete the selected record' click Yes", async () => {
      await app.waitText('Are you sure you want to delete the selected record');
      const toasts = os.watchToasts(app);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
      for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      const said = await toasts();
      await app.note(`delete: ${said}`);
      deleted = /deleted successfully/i.test(said);
      await app.sleep(2);
      await app.screenshot('TC_CPUR_151_list');
      halt(app);
      expect(said, "After delete: 'Record deleted successfully'").toMatch(/Record deleted successfully/i);
      expect(await app.page.locator(ROW(inv)).count(), 'the entry leaves the list').toBe(0);
    });

    await test.step('8. Note the stock of QA_Item_GST12 again', async () => {
      const now = await td.itemStock(app, ITEM);
      halt(app);
      expect(now, 'After delete: stock = S - 5 (the value before the receive)').toBe((s as number) - 5);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved && !deleted) {
        await pur.purchaseMenu(app, 'Stock Receive');
        await pur.deleteListRow(app, inv);
      }
      await os.home(app);
    });
  }
});

/** Test data: Purchase > Stock Receive (Alt+U) from SUPPLIER, Invoice No. `inv`, ITEM qty `qty` at rate 50, saved. */
async function stockReceive(app: App, inv: string, qty: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+u', { note: 'Stock Receive (Alt+U)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.fill('[formcontrolname="entryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'Invoice date: today' });
  await app.sleep(2);
  await pur.closePendingWindow(app);
  await pur.pickItem(app, ITEM);
  await pur.cell(app, 'quantity', qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.sleep(1.5);
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  await app.waitText('Select Party', { note: 'Saved: a new Stock Receive opens with its party list' });
  await app.note(`TEST DATA: Stock Receive ${inv} of ${qty} x ${ITEM}: ${await toasts()}`);
  await pur.leaveBill(app);
}
