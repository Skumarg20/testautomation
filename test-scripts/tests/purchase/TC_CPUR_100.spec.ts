// TC_CPUR_100: Convert a pending purchase order into a purchase bill through 'Pending Purchase Orders'   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase order create / save, the pending order window of the party ('Pending Orders of <party>'), the row's
// entryNo cell + Space + F10, 'Pending Order Item' + F10, the bill grid (col-id itemLinkID / quantity) and the order
// delete from purchase/TC_PUR_001 (passed 19-Nov-2026); bill save from lib/purchaseSteps.savePurchaseBill.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_100_<time>, the sheet's QA_Supplier) and its pending
// order QA_Item_GST12 qty 20 rate 50; the bill's Invoice No. AB<time> (the sheet's AB0001 made unique).
// Settings: 'Purchase Order' = Yes and 'Load Pending Orders' (purchase row, '#2' as TC_PUR_001) = Selection; the
// fixture puts both back.
// Data notes: company QA GST Billing General (os.COMPANY). Live TC_PUR_001 shows the window titled 'Pending Orders of
// <party>'; the sheet calls it 'Pending Purchase Orders': the window is found by the words 'Pending' and 'Order'.
// QUESTION: the order list's status word after a full conversion is not recorded; 'no longer pending' = the order row
// is gone or does not say 'Pending'.
// Destructive: creates a supplier, an order and a bill; the bill and the order are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = 20;
const ORDER_ROW = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;
const PENDING_WIN = '(//ngb-modal-window[contains(.,"Pending") and contains(.,"Order") and not(contains(.,"Pending Order Item"))])[last()]';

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

/** Purchase > Order > Create: `supplier`, one line `item` qty x rate, F10 F10 (TC_PUR_001). */
async function purchaseOrder(app: App, supplier: string, item: string, qty: number, rate: number): Promise<void> {
  await orderList(app);
  await app.press('F2', { note: 'Create / F2' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${item}")]`);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true, note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { insideModal: true, note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.click('#dontStore', { optional: true, insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await pur.home(app);
}

async function deleteOrders(app: App, supplier: string): Promise<void> {
  await orderList(app);
  for (let i = 0; i < 3 && (await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).count()); i++) {
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
  }
}

test("Convert a pending purchase order into a purchase bill through 'Pending Purchase Orders' → new supplier, order QA_Item_GST12 20 → Purchase > Bill (+) → supplier → Invoice No. → pick the order, Save → Pending Order Item Save → F10 save → items loaded, stock +20, order no longer pending",
  { tag: ['@TC_CPUR_100', '@p1', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_100', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_100');
  const inv = `AB${supplier.slice(-8)}`;

  // Preconditions: Load Pending Orders = Selection; a pending purchase order of the supplier for 20 qty
  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection', { note: 'Load Pending Orders (purchase) = Selection (put back after the test)' });
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);
  await purchaseOrder(app, supplier, ITEM, QTY, 50);
  const stockBefore = await td.itemStock(app, ITEM);
  expect(stockBefore, `stock of ${ITEM} is read`).not.toBeNull();

  await test.step('1. Open Purchase > Bill (+)', async () => {
    await pur.newPurchaseBill(app);                   // Purchase > Bill, Create: the 'Select Party' window opens
  });

  await test.step('2. Select QA_Supplier, Enter', async () => {
    await pur.pickParty(app, supplier);
    await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  });

  await test.step('3. Invoice No. AB0001', async () => {
    await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { note: 'Invoice Date: today' });
    await app.sleep(2);
  });

  await test.step("4. In 'Pending Purchase Orders' select the order, Save", async () => {
    await app.assertVisible(`xpath=${PENDING_WIN}`, { note: 'The pending order window of the supplier opens' });
    await app.click(`xpath=(${PENDING_WIN}//div[@role="row"][@row-index])[1]//div[@col-id="entryNo"]`, { insideModal: true, note: 'The test order' });
    await app.press('Space', { note: 'Select the order' });
    await app.sleep(1);
    await app.press('F10', { note: 'Save' });
    await app.waitText('Pending Order Item');
    await app.sleep(1.5);
  });

  await test.step("5. In 'Pending Order Item' click Save", async () => {
    await app.press('F10', { note: 'Save' });
    await app.sleep(3);
    // expected 1: the order items load in the bill
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: `${ITEM} loaded` });
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"${QTY}.00")]`, { note: `Qty ${QTY}.00 from the order` });
  });

  await test.step('6. Press F10 and save', async () => {
    const toasts = os.watchToasts(app);
    await pur.savePurchaseBill(app);
    for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), 'the bill is saved').toMatch(/Purchase Bill saved successfully/i);
    await pur.leaveBill(app);
  });

  // expected 2: stock rises by 20
  expect(await td.itemStock(app, ITEM), `stock of ${ITEM} rises by ${QTY}`).toBe((stockBefore as number) + QTY);
  // expected 3: the order is no longer pending
  await orderList(app);
  const rows = await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).allInnerTexts();
  await app.note(`Order rows of ${supplier}: ${rows.join(' || ').replace(/\s+/g, ' ')}`);
  await app.screenshot('TC_CPUR_100_orders');
  expect(rows.filter((r) => /\bPending\b/i.test(r)), 'the order is no longer pending').toEqual([]);

  // clean-up: delete the bill, then the order
  await pur.deleteBill(app, inv);
  await deleteOrders(app, supplier);
  await os.home(app);
});
