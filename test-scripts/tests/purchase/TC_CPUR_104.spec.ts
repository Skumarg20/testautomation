// TC_CPUR_104: Converted purchase order cannot be converted again from the list   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the case had no script).
// Selectors: purchase order create / save, pending order window, 'Pending Order Item' and the order list row menu from
// purchase/TC_PUR_001 (passed 19-Nov-2026); bill save from lib/purchaseSteps.savePurchaseBill.
// TODO live: the convert option of the order list row (sheet: 'Convert option / icon') is not recorded; it is looked for
// as a row-menu entry or row button whose text / title has 'Convert'.
// Settings: 'Purchase Order' = Yes, 'Load Pending Orders' (purchase row '#2') = Selection, setting 209 'Order
// Pending/Delete after convert into Bill/Challan - Purchase' = Pending (so the converted order stays in the list, as the
// precondition says); the fixture puts them back.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_104_<time>, the sheet's QA_Supplier), its order
// QA_Item_GST12 qty 5 rate 100 fully converted into the bill QA-PB-<time>.
// Data notes: company QA GST Billing General (os.COMPANY).
// QUESTION: the sheet's ref says no purchase-order-list use of AlertMsg.orderUsed was found (UNVERIFIED); the message
// 'Order converted in Bill/Challan' is asserted as the sheet expects.
// Destructive: creates a supplier, an order and a bill; the bill and the order are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const SETTING_209 = 'Order Pending/Delete after convert into Bill/Challan - Purchase';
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

/** Purchase > Order (+): `supplier`, QA_Item_GST12 qty x rate, F10 / Save. Returns the order number shown (when read). */
async function purchaseOrder(app: App, supplier: string, qty: number, rate: number): Promise<string> {
  await orderList(app);
  await app.press('F2', { note: 'Create (+)' });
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
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${ITEM}")]`);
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
  const no = await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '');
  await app.note(`Order No.: ${no || '(not read)'}`);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await pur.home(app);
  return no;
}

/** Alt+P -> supplier -> Invoice No. -> the pending order window: tick the (only) order, Save; 'Pending Order Item': keep, Save; F10 save. */
async function convert(app: App, supplier: string, inv: string, qty: number): Promise<void> {
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
  await app.assertVisible(`xpath=${PENDING_WIN}`, { note: 'The pending order window opens' });
  await app.click(`xpath=(${PENDING_WIN}//div[@role="row"][@row-index])[1]//div[@col-id="entryNo"]`, { insideModal: true, note: 'The test order' });
  await app.press('Space', { note: 'Tick the order' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save' });
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  await app.press('F10', { note: `Pending Order Item: keep Qty ${qty}, Save` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"${qty}.00")]`, { note: `Qty ${qty}.00 loaded` });
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), 'the bill itself saves normally').toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
}

/** Rows of the run's bills in the Purchase Bill list. */
async function billCount(app: App, t: string): Promise<number> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', t, { note: `Search the run's bills (${t})` });
  await app.sleep(2.5);
  return app.page.locator(`xpath=//div[@role="row"][@row-index][.//div[@col-id="partyBillNo"][contains(.,"${t}")]]`).count();
}

test('Converted purchase order cannot be converted again from the list → new supplier, order 5 fully converted into a bill → Purchase > Order → search the order → Convert → message "Order converted in Bill/Challan"; no bill window, nothing saved',
  { tag: ['@TC_CPUR_104', '@p2', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_104', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_104');
  const t = supplier.slice(-8);
  const inv = `QA-PB-${t}`;
  let orderNo = '';
  let said = '';

  // Precondition: a purchase order of the supplier already fully converted into a purchase bill
  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection');
  await app.setSetting(`${SETTING_209} = Pending`);
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);
  orderNo = await purchaseOrder(app, supplier, 5, 100);
  await convert(app, supplier, inv, 5);
  const billsBefore = await billCount(app, t);
  expect(billsBefore, 'the converting bill is saved').toBe(1);

  await test.step("1. Open Purchase > Order; the 'Purchase Order' list opens", async () => {
    await orderList(app);
  });

  await test.step('2. Search the converted order number', async () => {
    await app.fill('#SearchBox >> visible=true', orderNo || supplier, { note: `Search ${orderNo || supplier}` });
    await app.sleep(2.5);
    await app.assertVisible(`xpath=${ORDER_ROW(supplier)}[1]`, { note: 'The converted order is listed' });
  });

  await test.step('3. Select the row and click the Convert option / icon of that row', async () => {
    const toasts = os.watchToasts(app);
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { note: 'Select the row' });
    const button = `xpath=${ORDER_ROW(supplier)}[1]//*[(self::button or self::a or self::i) and (contains(@title,"Convert") or contains(normalize-space(),"Convert"))]`;
    if (await app.page.locator(button).count()) {
      await app.click(button, { note: 'Convert icon of the row' });
    } else {
      await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu' });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[contains(normalize-space(),"Convert")]', { note: 'Convert' });
    }
    await app.sleep(3);
    said = `${await toasts()} ${await omore.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  });

  await test.step('4. Read the message shown', async () => {
    await app.note(`Message: ${said || '(nothing)'}`);
    await app.screenshot('TC_CPUR_104');
    expect(said, "message 'Order converted in Bill/Challan' is shown").toMatch(/Order converted in Bill\s*\/\s*Challan/i);
    expect(await app.page.locator('input[id^="txtentryNo"]').filter({ visible: true }).count(), 'no bill / challan window opens').toBe(0);
    await os.okAlerts(app);
    expect(await billCount(app, t), 'nothing is saved: still only the one converting bill').toBe(billsBefore);
  });

  // clean-up: delete the bill, then the order
  await pur.deleteBill(app, inv);
  await orderList(app);
  for (let i = 0; i < 2 && (await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).count()); i++) {
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
  }
  await os.home(app);
});
