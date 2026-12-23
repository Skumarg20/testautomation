// TC_CPUR_099: Create a purchase order with party and item; no stock or ledger effect   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Order list ('Purchase Order List'), Create F2, Select Party, item grid, F10 F10 save, row menu
// Delete ('Do you want to delete this Order No.') from purchase/TC_PUR_001 (passed 19-Nov-2026); Item List stock from
// lib/testData.itemStock; ledger balance from lib/outstandingMoreSteps.ledgerBalance (live 14-Dec-2026).
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_099_<time>, the sheet's QA_Supplier); the order
// QA_Item_GST12 qty 20 rate 50.
// Data notes: company QA GST Billing General (os.COMPANY); 'Purchase Order' = Yes is made sure of (fixture puts it back).
// A new supplier has no balance, so 'supplier ledger unchanged' = the same balance as before the order (none / 0).
// QUESTION: the order list's Status words are not recorded; a pending order is expected to show 'Pending'.
// Destructive: creates a supplier and a purchase order; the order is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ORDER_ROW = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;

async function newSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, name);
  await pur.leaveBill(app);
}

async function orderList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Order');
  await app.waitText('Purchase Order List');
  await app.sleep(2);
}

/** Purchase Order list: delete every order of `supplier` (clean-up, every step optional). */
async function deleteOrders(app: App, supplier: string): Promise<void> {
  await orderList(app);
  for (let i = 0; i < 3 && (await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).count()); i++) {
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true, note: 'Focus the test order' });
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true, note: 'Row menu' });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true, note: 'Delete' });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes' });
    await app.sleep(4);
  }
}

test('Create a purchase order with party and item; no stock or ledger effect → new supplier → Purchase > Order > Create → QA_Item_GST12 Qty 20 Rate 50 → F10 → order pending in the Purchase Order List; stock and supplier ledger unchanged',
  { tag: ['@TC_CPUR_099', '@p1', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_099', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_099');
  let toasts: () => Promise<string> = async () => '';

  // Preconditions: QA company, supplier and item; note QA_Item_GST12 stock and the supplier's balance
  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);
  const stockBefore = await td.itemStock(app, ITEM);
  expect(stockBefore, `stock of ${ITEM} is read`).not.toBeNull();
  const balBefore = os.num(await omore.ledgerBalance(app, supplier));

  await test.step('1. Open Purchase > Order > Create / F2', async () => {
    await orderList(app);
    await app.press('F2', { note: 'Create / F2' });
    await app.waitText('Select Party');
    await app.sleep(1.5);
  });

  await test.step('2. Keep Date', async () => {
    // the order date stays as offered (today)
  });

  await test.step('3. In Party Name press Spacebar, select QA_Supplier, Enter', async () => {
    await app.press('Space', { target: '[formcontrolname="ledgerName"]', optional: true, unlessText: 'Select Party', note: 'Spacebar in Party Name' });
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.sleep(3);
    await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  });

  await test.step('4. Select QA_Item_GST12', async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
    await app.sleep(3);
    await app.press('Enter', { target: 'input#searchItems' });
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${ITEM}")]`, { note: `Line 1 is ${ITEM}` });
  });

  await test.step('5. Qty 20, Rate 50', async () => {
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', 20, { insideModal: true, note: 'Qty 20' });
    await app.press('Enter', { target: '#txt-quantity-0' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: none' });
    await app.sleep(1.5);
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', 50, { insideModal: true, note: 'Rate 50' });
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
    await app.sleep(1.5);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { note: 'Disc: next line' });
    await app.sleep(2);
  });

  await test.step('6. Press F10', async () => {
    toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10' });
    await app.sleep(2.5);
    await app.press('F10', { note: 'F10 (save)' });
    await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
    await app.note(`Save said: ${await toasts()}`);
    expect(await toasts(), 'the order saves').toMatch(/saved successfully/i);
    await app.press('Escape');
    await app.sleep(1.5);
  });

  // expected 1: the order is pending in the Purchase Order List
  await orderList(app);
  await app.assertVisible(`xpath=${ORDER_ROW(supplier)}[1]`, { note: `Order of ${supplier} in the list` });
  const row = (await app.page.locator(`xpath=${ORDER_ROW(supplier)}[1]`).innerText()).replace(/\s+/g, ' ');
  await app.note(`Order row: ${row}`);
  await app.screenshot('TC_CPUR_099_list');
  expect(row, 'the order is pending').toMatch(/Pending/i);
  // expected 2: stock and supplier ledger unchanged
  expect(await td.itemStock(app, ITEM), `stock of ${ITEM} unchanged`).toBe(stockBefore);
  expect(os.num(await omore.ledgerBalance(app, supplier)), 'supplier ledger unchanged').toBe(balBefore);

  // clean-up: delete the test order
  await deleteOrders(app, supplier);
  await os.home(app);
});
