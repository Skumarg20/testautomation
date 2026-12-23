// TC_CPUR_102: 'Load Pending Orders' = Automatic loads all pending orders without the picker   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase order create / save / delete and the bill header from purchase/TC_PUR_001 (passed 19-Nov-2026);
// the bill grid cells col-id itemLinkID / quantity as TC_PUR_001; leaving a bill from lib/purchaseSteps.leaveBill.
// Setting: Control Room 'Load Pending Orders' (setting 286; purchase row '#2' as TC_PUR_001) set with app.setSetting
// (saves and refreshes); the fixture puts it back to its start value (Selection, the default) after the test.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_102_<time>, the sheet's QA_Supplier) and its two
// pending orders QA_Item_GST12 qty 5 and qty 3 (rate 100).
// Data notes: company QA GST Billing General (os.COMPANY).
// QUESTION: live evidence contradicts the sheet: purchase/TC_PUR_001 (passed 19-Nov-2026, QA Automobile) ran with
// 'Load Pending Orders #2 = Automatic' and the window 'Pending Orders of QA_Supplier' DID open. The sheet's expected
// (no picker window) is asserted.
// Destructive: creates a supplier and two orders; the bills are left unsaved and the orders are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ORDER_ROW = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;
const PENDING_WIN = 'xpath=//ngb-modal-window[contains(.,"Pending") and (contains(.,"Order") or contains(.,"Challan"))]';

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
  for (let i = 0; i < 4 && (await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).count()); i++) {
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
    await app.click(`xpath=${ORDER_ROW(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
  }
}

/** Alt+P -> supplier -> 'Start Manual Entry' when asked -> Invoice No. Enter -> Invoice Date Enter. */
async function billToInvoiceNo(app: App, supplier: string, inv: string): Promise<void> {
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
  await app.sleep(3);
}

/** Item lines in the bill grid: [item text, quantity] of every row that has an item. */
async function gridLines(app: App): Promise<{ item: string; qty: number }[]> {
  const raw = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'))
    .map((r) => [((r.querySelector('[col-id="itemLinkID"]') as HTMLElement | null)?.innerText || '').trim(),
      ((r.querySelector('[col-id="quantity"]') as HTMLElement | null)?.innerText || '').trim()]));
  return (raw as string[][]).filter(([i]) => i).map(([item, q]) => ({ item, qty: os.num(q) }));
}

test("'Load Pending Orders' = Automatic loads all pending orders without the picker → new supplier, orders 5 and 3 → Automatic: bill header → no pending window, both lines (5 and 3) in the grid → Not Required: no window, empty grid → nothing saved",
  { tag: ['@TC_CPUR_102', '@p2', '@purchase', '@order', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_102', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_102');
  const t = supplier.slice(-8);

  // Preconditions: QA company, supplier and item; two pending orders of the supplier (qty 5 and qty 3)
  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);
  await purchaseOrder(app, supplier, ITEM, 5, 100);
  await purchaseOrder(app, supplier, ITEM, 3, 100);

  await test.step("1. Control Room > Configure: search 'Load Pending Orders', set Automatic, Esc, Save and refresh the page", async () => {
    await app.setSetting('Load Pending Orders #2 = Automatic', { note: 'Load Pending Orders (purchase) = Automatic (put back after the test)' });
  });

  await test.step("2-5. Open Purchase > Bill (+) (Alt+P); pick QA_Supplier, Enter; 'Start Manual Entry' if asked; type a new Invoice No., Enter; keep today's date, Enter", async () => {
    await billToInvoiceNo(app, supplier, `QA-PB-${t}`);
  });

  await test.step("6. Look at the screen after Invoice No. Enter: no 'Pending Purchase Orders' window should open", async () => {
    await app.screenshot('TC_CPUR_102_automatic');
    expect(await app.page.locator(PENDING_WIN).filter({ visible: true }).count(), 'Automatic: no pending order picker window').toBe(0);
  });

  await test.step('7. Look at the item grid: the lines of both pending orders are loaded', async () => {
    const lines = await gridLines(app);
    await app.note(`Grid lines: ${JSON.stringify(lines)}`);
    expect(lines.filter((l) => l.item.includes(ITEM)).map((l) => l.qty).sort(), 'Automatic: items of both pending orders (qty 5 and 3) are in the grid').toEqual([3, 5]);
  });

  await test.step('8. Esc and close the bill without saving (Yes to discard)', async () => {
    await pur.leaveBill(app);
  });

  await test.step("9. Control Room: set 'Load Pending Orders' = Not Required, Save, refresh", async () => {
    await app.setSetting('Load Pending Orders #2 = Not Required');
  });

  await test.step('10. Repeat Purchase > Bill (+) -> QA_Supplier -> Invoice No. Enter and look for any pending window', async () => {
    await billToInvoiceNo(app, supplier, `QA-PB2-${t}`);
    await app.screenshot('TC_CPUR_102_not_required');
    expect(await app.page.locator(PENDING_WIN).filter({ visible: true }).count(), 'Not Required: no pending order window appears').toBe(0);
    expect(await gridLines(app), 'Not Required: the grid stays empty').toEqual([]);
  });

  await test.step('11. Close without saving and restore the setting to Selection', async () => {
    await pur.leaveBill(app);
    await app.setSetting('Load Pending Orders #2 = Selection');
  });

  // expected 3: nothing is saved - no purchase bill of the supplier, both orders still in the order list
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', t, { note: `Search the run's bills (${t})` });
  await app.sleep(2.5);
  expect(await app.page.locator(`xpath=//div[@role="row"][@row-index][.//div[@col-id="partyBillNo"][contains(.,"${t}")]]`).count(), 'nothing is saved: no bill of this run').toBe(0);
  await orderList(app);
  expect(await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).count(), 'both orders are still there').toBe(2);

  // clean-up: delete the two test orders
  await deleteOrders(app, supplier);
  await os.home(app);
});
