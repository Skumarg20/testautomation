// TC_CPUR_105: Pick Rate/Discount from Purchase Order fills the bill rate from the order   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the case had no script).
// Selectors: purchase order create / save / delete, pending order window and 'Pending Order Item' from
// purchase/TC_PUR_001 (passed 19-Nov-2026); the grid cells #txt-discount1-N / col-id salePurchaseRate / discount1 from
// lib/purchaseSteps.ts (cellAt, itemLine).
// Settings: 'Purchase Order' = Yes, 'Load Pending Orders' (purchase row '#2') = Selection and 'Pick Rates & Discounts
// from Order' (setting 4354) = Both, later No; all set with app.setSetting and put back by the fixture.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_105_<time>, the sheet's QA_Supplier) and its pending
// order QA_Item_GST12 qty 2 rate 48 Disc 2%. No bill is saved.
// Data notes: company QA GST Billing General (os.COMPANY).
// QUESTION: the option names of setting 4354 are not documented (refs: UNVERIFIED); 'Both' and 'No' are the sheet's words.
// QUESTION: the precondition 'QA_Item_GST12 has purchase rate 50 in the item master' is master data the script does not
// make (changing the shared item's rate is not allowed here); the sheet's 50.00 is asserted.
// Destructive: creates a supplier and an order; the bills are left unsaved, the order is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const PICK = 'Pick Rates & Discounts from Order';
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

/** Purchase > Order (+): `supplier`, QA_Item_GST12 qty / rate / Disc %, Save. */
async function purchaseOrder(app: App, supplier: string, qty: number, rate: number, disc: number): Promise<void> {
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
  await app.press('Control+a', { target: '#txt-discount1-0' });
  await app.fill('#txt-discount1-0', disc, { insideModal: true, note: `Disc% ${disc}` });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await pur.home(app);
}

/** Steps 3-7: Alt+P -> supplier -> 'Start Manual Entry' -> Invoice No. Enter Enter -> tick the order, Save -> 'Pending Order Item' Save. */
async function loadOrder(app: App, supplier: string, inv: string): Promise<void> {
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
  await app.press('F10', { note: 'Pending Order Item: Save' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: `${ITEM} loaded` });
}

/** Rate and Disc% shown on line 1 of the bill. */
async function line1(app: App): Promise<{ rate: number; disc: number }> {
  const cell = async (col: string) => (await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`).innerText().catch(() => '')).trim();
  const rate = await cell('salePurchaseRate');
  const disc = await cell('discount1');
  await app.note(`Line 1: Rate '${rate}', Disc% '${disc}'`);
  return { rate: os.num(rate), disc: os.num(disc) };
}

test('Pick Rate/Discount from Purchase Order fills the bill rate from the order → Pick Rates & Discounts = Both → order QA_Item_GST12 2 x 48, Disc 2% → bill: load the order → Rate 48.00, Disc 2% → setting No → Rate 50.00 (item master), no order discount',
  { tag: ['@TC_CPUR_105', '@p2', '@purchase', '@order', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_105', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_105');
  const t = supplier.slice(-8);

  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection');
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);

  await test.step("1. Control Room: search 'Pick Rate', set it to pick Rate and Discount (Both), Esc, Save, refresh", async () => {
    await app.setSetting(`${PICK} = Both`, { note: 'Pick Rates & Discounts from Order = Both (put back after the test)' });
  });

  await test.step('2. Create the purchase order: Purchase > Order (+), QA_Supplier, QA_Item_GST12 qty 2 rate 48 Disc% 2, Save', async () => {
    await purchaseOrder(app, supplier, 2, 48, 2);
  });

  await test.step("3-7. Purchase > Bill (+) (Alt+P); QA_Supplier, Enter; 'Start Manual Entry' if asked; new Invoice No., Enter, Enter; tick the order and Save; Save the 'Pending Order Item' window", async () => {
    await loadOrder(app, supplier, `QA-PB-${t}`);
  });

  await test.step('8. Look at the Rate and Disc% columns of the loaded line', async () => {
    await app.screenshot('TC_CPUR_105_both');
    const l = await line1(app);
    expect(l.rate, 'Both: bill line shows Rate 48.00 taken from the order').toBe(48);
    expect(l.disc, 'Both: bill line shows Disc 2% taken from the order').toBe(2);
  });

  await test.step('9. Esc without saving; set the setting to No, repeat steps 3-7 and look at the rate again', async () => {
    await pur.leaveBill(app);
    await app.setSetting(`${PICK} = No`);
    await loadOrder(app, supplier, `QA-PB2-${t}`);
    await app.screenshot('TC_CPUR_105_no');
    const l = await line1(app);
    expect(l.rate, 'No: bill line shows the item master purchase rate 50.00').toBe(50);
    expect(l.disc, 'No: no order discount').toBe(0);
    await pur.leaveBill(app);
  });

  // clean-up: delete the test order (no bill was saved)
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
