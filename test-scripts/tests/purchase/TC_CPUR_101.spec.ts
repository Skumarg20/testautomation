// TC_CPUR_101: Partial conversion - bill 12 of 20 ordered leaves the order pending with 8   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: order create / save, pending order window (row entryNo + Space + F10), 'Pending Order Item' (F10), the bill
// grid and the order delete from purchase/TC_PUR_001 (passed 19-Nov-2026); the Qty cell of 'Pending Order Item'
// (dblclick col-id quantity, Ctrl+A, type) from the old AI script; bill save from lib/purchaseSteps.savePurchaseBill;
// Report > Inventory Report > Pending Order as reports/TC_CPUR_199 (Reports menu link, 'Inventory Report' tab).
// TODO live: the Pending Order report's Status box and its pending-qty column are not recorded.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_101_<time>, the sheet's QA_Supplier); the order
// QA_Item_GST12 qty 20 rate 100; the bill QA-PB-<time> of 12.
// Settings: 'Purchase Order' = Yes, 'Load Pending Orders' (purchase row '#2', as TC_PUR_001) = Selection; put back by the fixture.
// Data notes: company QA GST Billing General (os.COMPANY). A new supplier has only this order, so its rows are the test's.
// Destructive: saves an order and a bill; the bill and the order are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ORDERED = 20;
const BILLED = 12;
const ORDER_ROW = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;
const PENDING_WIN = '(//ngb-modal-window[contains(.,"Pending") and contains(.,"Order") and not(contains(.,"Pending Order Item"))])[last()]';
const ITEM_WIN = '(//ngb-modal-window[contains(.,"Pending Order Item")])[last()]';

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

/** New purchase bill (Alt+P) of `supplier` with Invoice No. `inv` (Enter, Enter): the pending order window opens. */
async function billHeader(app: App, supplier: string, inv: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);               // Enter; 'Start Manual Entry' when asked
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
}

/** In the pending order window: tick the (only) order of the new supplier and Save: 'Pending Order Item' opens. */
async function pickOrder(app: App): Promise<void> {
  await app.assertVisible(`xpath=${PENDING_WIN}`, { note: 'The pending order window opens' });
  await app.click(`xpath=(${PENDING_WIN}//div[@role="row"][@row-index])[1]//div[@col-id="entryNo"]`, { insideModal: true, note: 'The test order' });
  await app.press('Space', { note: 'Tick the order' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save' });
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
}

/** Quantity shown in the 'Pending Order Item' row of ITEM (first number of the Qty cell, e.g. '8 + 0' -> 8). */
async function pendingItemQty(app: App): Promise<number> {
  const t = await app.page.locator(`xpath=(${ITEM_WIN}//div[@role="row"][.//div[contains(.,"${ITEM}")]]//div[@col-id="quantity"])[1]`).innerText().catch(() => '');
  await app.note(`Pending Order Item: Qty cell '${t}'`);
  return os.num(t);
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

test('Partial conversion - bill 12 of 20 ordered leaves the order pending with 8 → new supplier → order QA_Item_GST12 20 x 100 → bill: pick the order, Pending Order Item Qty 12 → save → order still offered with 8 pending, status Partial, Pending Order report 8',
  { tag: ['@TC_CPUR_101', '@p1', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_101', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_101');
  const t = supplier.slice(-8);
  const inv = `QA-PB-${t}`;
  const inv2 = `QA-PB2-${t}`;
  let orderNo = '';

  // Preconditions: admin user, QA company, settings, supplier and item
  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection', { note: 'Load Pending Orders (purchase) = Selection (put back after the test)' });
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);

  await test.step("1. Open Purchase > Order (+); the 'Purchase Order' window opens", async () => {
    await orderList(app);
    await app.press('F2', { note: 'Create (+)' });
    await app.waitText('Select Party');
    await app.sleep(1.5);
  });

  await test.step('2. Select Party: QA_Supplier, press Enter', async () => {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.sleep(3);
    await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  });

  await test.step('3. In the item grid pick QA_Item_GST12, Qty 20, Rate 100, press Enter', async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true });
    await app.sleep(3);
    await app.press('Enter', { target: 'input#searchItems' });
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${ITEM}")]`);
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', ORDERED, { insideModal: true, note: `Qty ${ORDERED}` });
    await app.press('Enter', { target: '#txt-quantity-0' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-free-0', optional: true });
    await app.sleep(1.5);
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', 100, { insideModal: true, note: 'Rate 100' });
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
    await app.sleep(1.5);
    await app.click('#dontStore', { optional: true, insideModal: true });
    await app.press('Enter');
    await app.sleep(2);
  });

  await test.step('4. Press F10 / click Save and confirm Save; note the order number (e.g. OP0000xx)', async () => {
    orderNo = await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '');
    await app.note(`Order No.: ${orderNo || '(not read)'}`);
    await app.press('F10');
    await app.sleep(2.5);
    await app.press('F10');
    await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
    await app.press('Escape');
    await app.sleep(1.5);
  });

  await test.step("5-8. Open Purchase > Bill (+) (Alt+P); pick QA_Supplier, Enter; 'Start Manual Entry' if asked; type a new Invoice No., Enter; keep today's date, Enter", async () => {
    await billHeader(app, supplier, inv);
  });

  await test.step("9. The 'Pending Purchase Orders' window opens: tick the order noted above and click Save", async () => {
    await pickOrder(app);
  });

  await test.step("10. In the 'Pending Order Item' window change Qty of QA_Item_GST12 from 20 to 12 and click Save", async () => {
    expect(await pendingItemQty(app), `the order item offers ${ORDERED}`).toBe(ORDERED);
    await app.dblclick(`xpath=(${ITEM_WIN}//div[@role="row"][.//div[contains(.,"${ITEM}")]]//div[@col-id="quantity"])[1]`, { insideModal: true, note: 'Qty cell' });
    await app.sleep(1);
    await app.press('Control+a');
    for (const k of String(BILLED)) await app.press(k, { note: `Qty ${BILLED}` });
    await app.press('Enter');
    await app.sleep(1);
    await app.press('F10', { note: 'Save' });
    await app.sleep(3);
  });

  await test.step('11. Check the bill grid shows Qty 12, then press F10 and Save the bill', async () => {
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: `${ITEM} loaded` });
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"${BILLED}.00")]`, { note: `Qty ${BILLED}.00` });
    const toasts = os.watchToasts(app);
    await pur.savePurchaseBill(app);
    for (let i = 0; i < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); i++) await app.sleep(0.5);
    expect(await toasts(), `the bill saves with Qty ${BILLED} of ${ITEM}`).toMatch(/Purchase Bill saved successfully/i);
    await pur.leaveBill(app);
  });

  await test.step("12. Open Purchase > Bill (+) again, pick QA_Supplier, type a new Invoice No. and look at the 'Pending Purchase Orders' window", async () => {
    await billHeader(app, supplier, inv2);
    await app.screenshot('TC_CPUR_101_pending');
    await pickOrder(app);                              // the order is still offered
    expect(await pendingItemQty(app), `its item shows pending qty ${ORDERED - BILLED}`).toBe(ORDERED - BILLED);
  });

  await test.step('13. Esc out without saving; open Report > Inventory Report > Pending Order (Purchase Reports) with Status = Pending and find the order', async () => {
    await pur.leaveBill(app);
    // order status: Partial (not Converted)
    await orderList(app);
    const row = (await app.page.locator(`xpath=${ORDER_ROW(supplier)}[1]`).innerText()).replace(/\s+/g, ' ');
    await app.note(`Order row: ${row}`);
    expect(row, 'order status is Partial').toMatch(/Partial/i);
    expect(row, 'order status is not Converted').not.toMatch(/Converted/i);
    // the pending order report
    await pur.home(app);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Reports' });
    await app.clickText('Inventory Report');
    await app.clickText('Pending Order');
    await app.sleep(3);
    await app.select('xpath=(//*[normalize-space(text())="Status"]/following::select[1])[1]', 'Pending', { note: 'Status = Pending' });
    await app.click('xpath=//button[normalize-space()="Ok" or normalize-space()="OK" or normalize-space()="Show" or normalize-space()="Apply"]', { optional: true, note: 'Show the report' });
    await app.sleep(4);
    await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    await app.screenshot('TC_CPUR_101_report');
    const lines = await app.page.locator(`xpath=//div[@role="row"][@row-index][contains(.,"${supplier}") or ${orderNo ? `contains(.,"${orderNo}")` : 'false()'}]`).allInnerTexts();
    await app.note(`Pending Order report rows: ${lines.join(' || ').replace(/\s+/g, ' ')}`);
    expect(lines.length, 'the pending order report lists the order').toBeGreaterThan(0);
    expect(lines.join(' '), `the report shows ${ORDERED - BILLED} pending`).toMatch(new RegExp(`(^|[^\\d.])${ORDERED - BILLED}(\\.0+)?([^\\d.]|$)`));
  });

  // clean-up: delete the bill, then the order
  await pur.deleteBill(app, inv);
  await deleteOrders(app, supplier);
  await os.home(app);
});
