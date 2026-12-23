// TC_CPUR_103: 'Order Pending/Delete after convert' = Delete removes the order once converted   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase order create / save / delete, the pending order window (row entryNo + Space + F10) and 'Pending
// Order Item' (F10) from purchase/TC_PUR_001 (passed 19-Nov-2026); bill save from lib/purchaseSteps.savePurchaseBill.
// Settings: 'Purchase Order' = Yes, 'Load Pending Orders' (purchase row '#2') = Selection, and setting 209 'Order
// Pending/Delete after convert into Bill/Challan - Purchase' (Pending / Delete), all with app.setSetting; the fixture
// puts every one back after the test.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_103_<time>, the sheet's QA_Supplier); order A
// (QA_Item_GST12 qty 5 rate 100) converted with Delete, order B (same) converted with Pending; bills QA-PB-<time> / QA-PB2-<time>.
// Data notes: company QA GST Billing General (os.COMPANY). Orders are told apart by the supplier (new, only these orders).
// Setting 209 (19-Dec-2026, code-kb): Profiler.cs:1089 comment "Order Pending/Delete after convert into Bill/Challan
// -Purchase", options 1 Pending / 2 Delete (StaticDataDal.OrderPendingDelete, lookup 1152). The screen row would be
// select#ddl3146 (Helper.services.ts getControlSource case 3146 -> field 209, slot 6), but its design row in
// ControlRoomDesignData.cs (ParentBindCode 506, bindCode 3146) is COMMENTED OUT, so the Control Room screen does not show
// it: run 1 (18-Dec) found no such label, and the crawler's 548 Control Room dropdowns have no ddl3146 and no row with
// options Pending / Delete. The test looks for the row first (by that name, else by id ddl3146) and is BLOCKED if the
// screen does not show it, before it makes any data.
// Destructive: creates a supplier, two orders and two bills; the bills and order B are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as cr from '../../lib/controlRoom';
import { EnvironmentNotReady } from '../../lib/errors';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
let SETTING_209 = 'Order Pending/Delete after convert into Bill/Challan -Purchase';

/** The Control Room row of setting 209 as the screen shows it: by its name, else by its control id ddl3146; BLOCKED if neither. */
async function findSetting209(app: App): Promise<string> {
  await cr.openControlRoom(app.page);
  const rows = await cr.rowsLive(app.page);
  for (const label of [SETTING_209, 'ddl3146']) {
    try {
      const r = cr.pickRow(rows, label);
      const opts = (r.options ?? []).map((o) => o.trim().toLowerCase());
      if (opts.length && !(opts.includes('pending') && opts.includes('delete'))) continue;
      await app.note(`Setting 209 row: ${JSON.stringify(r.label)} [${r.css}] = ${JSON.stringify(r.value)}, options ${JSON.stringify(r.options)}`);
      return label;
    } catch {
      /* not this way */
    }
  }
  throw new EnvironmentNotReady(`BLOCKED: setting 209 'Order Pending/Delete after convert into Bill/Challan -Purchase' (Pending / Delete) is not on the Control Room screen of ${os.COMPANY}: no row with that label and no select#ddl3146 among ${rows.length} rows. Its design row (ControlRoomDesignData.cs, ParentBindCode 506, bindCode 3146) is commented out in the app, so the setting cannot be changed from the UI.`);
}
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

async function orderRows(app: App, supplier: string): Promise<string[]> {
  await orderList(app);
  const rows = (await app.page.locator(`xpath=${ORDER_ROW(supplier)}`).allInnerTexts()).map((r) => r.replace(/\s+/g, ' '));
  await app.note(`Order rows of ${supplier}: ${rows.join(' || ') || '(none)'}`);
  return rows;
}

test("'Order Pending/Delete after convert' = Delete removes the order once converted → setting 209 = Delete → order 5 → bill from it → order gone from the list → setting Pending → order 5 → bill → order stays with status Converted",
  { tag: ['@TC_CPUR_103', '@p2', '@purchase', '@order', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_103', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_103');
  const t = supplier.slice(-8);
  const invA = `QA-PB-${t}`;
  const invB = `QA-PB2-${t}`;
  let orderA = '';

  await app.useCompany(os.COMPANY);
  await app.setSetting('Purchase Order = Yes');
  await app.setSetting('Load Pending Orders #2 = Selection');
  SETTING_209 = await findSetting209(app);
  await td.ensureItem(app, ITEM);
  await newSupplier(app, supplier);

  await test.step("1. Control Room: search 'Order Pending/Delete after convert', set the Purchase option = Delete, Esc, Save, refresh", async () => {
    await app.setSetting(`${SETTING_209} = Delete`, { note: 'Setting 209 (purchase) = Delete (put back after the test)' });
  });

  await test.step("2-5. Open Purchase > Order (+); Select Party: QA_Supplier, Enter; QA_Item_GST12, Qty 5, Rate 100, Enter; F10 / Save and confirm Save; note the order number", async () => {
    orderA = await purchaseOrder(app, supplier, 5, 100);
    expect((await orderRows(app, supplier)).length, 'the order is saved').toBe(1);
  });

  await test.step("6-11. Purchase > Bill (+) (Alt+P); QA_Supplier, Enter; 'Start Manual Entry' if asked; new Invoice No., Enter, Enter; tick the order, Save; 'Pending Order Item' keep Qty 5, Save; F10 and Save the bill", async () => {
    await convert(app, supplier, invA, 5);
  });

  await test.step("12. Open Purchase > Order and search the order number in the 'Purchase Order' list", async () => {
    const rows = await orderRows(app, supplier);
    await app.screenshot('TC_CPUR_103_delete');
    expect(rows.filter((r) => !orderA || r.includes(orderA)), 'With Delete: the fully converted order is no longer shown in the Purchase Order list').toEqual([]);
  });

  await test.step('13. Set the setting back to Pending, repeat with a new order and look at the list again', async () => {
    await app.setSetting(`${SETTING_209} = Pending`);
    await purchaseOrder(app, supplier, 5, 100);
    await convert(app, supplier, invB, 5);
    const rows = await orderRows(app, supplier);
    await app.screenshot('TC_CPUR_103_pending');
    expect(rows.length, 'With Pending: the converted order stays in the list').toBe(1);
    expect(rows[0], 'its status is Converted').toMatch(/Converted/i);
  });

  // clean-up: delete both bills and the kept order
  await pur.deleteBill(app, invA);
  await pur.deleteBill(app, invB);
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
