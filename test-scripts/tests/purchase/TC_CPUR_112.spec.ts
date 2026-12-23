// TC_CPUR_112: Close a pending purchase order: Closed in the list, not offered in a bill, in the report's Close status   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: a fresh supplier QA_Sup_CPUR112_<time>; its pending purchase order P (QA_Item_GST12 10 x 100) that is
//   closed, plus - for the 4th expected result - a second order V fully converted into bill QA-PB-<time>-V (all 10).
//   A bill opened in step 5 is left with Esc. Clean-up: the bill, then all orders of the supplier are deleted.
// Data notes: the sheet names QA_Supplier; a fresh supplier makes this run's orders the only ones of that party.
//   Company QA GST Billing General (os.COMPANY).
// Settings: 'Purchase Order' = Yes and 'Load Pending Orders' (purchase row '#2') = Selection (purchase/TC_CPUR_100);
//   app.setSetting: put back by the teardown.
// UNVERIFIED (sheet): the label of the close action of the order list; any row-menu entry with the word 'close' is used.
// TODO live: the Pending Order report screen (see the helper pendingOrderReport).
// Destructive: yes (supplier, two orders and one bill made; orders and bill deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const ITEM = 'QA_Item_GST12';
/** The pending order window of the party: live TC_PUR_001 'Pending Orders of <party>', the sheet 'Pending Purchase Orders'. */
const PENDING_WIN = '(//ngb-modal-window[contains(.,"Pending") and contains(.,"Order") and not(contains(.,"Pending Order Item"))])[last()]';
const ORDER_ROWS = (supplier: string) => `(//div[@role="row"][@row-index][.//div[@col-id="tmp_LedgerName" and normalize-space()="${supplier}"]])`;
const TYPE_BOX = 'input[id^="txtSaleType"] >> visible=true';

/** Purchase > Order: the 'Purchase Order List' (purchase/TC_CPUR_100). */
async function orderList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Order');
  await app.waitText('Purchase Order List');
  await app.sleep(2);
}

/** A new supplier `name`, created from the Select Party list of a purchase bill (purchase/TC_CPUR_100). */
async function newSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await om.createSupplier(app, name);
  await pur.leaveBill(app);
}

/**
 * Purchase > Order > Create (live TC_PUR_001 via TC_CPUR_100): `supplier`, `beforeItem` (e.g. a Purchase Type), one line
 * ITEM qty x rate, F10 F10. Returns the Order No. read from the header (TODO live: [formcontrolname="entryNo"] as on
 * the challan windows).
 */
async function purchaseOrder(app: App, supplier: string, qty: number, rate: number, beforeItem?: () => Promise<void>): Promise<string> {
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
  const no = await app.readValue('[formcontrolname="entryNo"]', 'orderNo', { note: 'Order No.' });
  if (beforeItem) await beforeItem();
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
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Select Party', { note: 'Order saved; a new order opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await pur.home(app);
  return no;
}

/** Text of the order list row of order `no` ('' when it is not listed). The list is searched for `no` first. */
async function orderRowText(app: App, no: string): Promise<string> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  const t = await app.page.locator(`xpath=${pur.listRow(no)}`).first().innerText({ timeout: 3000 }).catch(() => '');
  return t.replace(/\s+/g, ' ').trim();
}

/** In the open order list: the row of `no` -> its menu -> the Close action -> Yes. Returns what the app said. */
async function closeOrder(app: App, no: string): Promise<{ offered: boolean; said: string }> {
  const toasts = os.watchToasts(app);
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  await app.click(`xpath=${pur.listRow(no)}//div[@col-id="tmp_LedgerName"]`, { note: `Select order ${no}` });
  await app.sleep(1);
  await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  // UNVERIFIED (sheet): the label of the close action; any menu entry with the word 'close'
  const item = 'xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[contains(translate(normalize-space(),"CLOSE","close"),"close")]';
  const menu = (await app.page.locator('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  await app.note(`Row menu of ${no}: ${menu || '(none)'}`);
  const offered = !app.failed && (await app.page.locator(item).count()) > 0;
  if (offered) {
    await app.click(item, { note: 'Close order' });
    await app.sleep(2);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Confirm Yes' });
    await app.sleep(3);
  } else {
    await app.press('Escape', { optional: true, note: 'Close the row menu' });
  }
  const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Close order ${no}: ${offered ? 'offered' : 'not offered'}; said: ${said || '(nothing)'}`);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'OK on a message (when shown)' });
  return { offered, said };
}

/** Purchase > Bill (+): `supplier`, Invoice No. `inv` (Enter), date (Enter). Was the pending order window opened? */
async function billHeaderFor(app: App, supplier: string, inv: string): Promise<boolean> {
  await pur.newPurchaseBill(app);
  await pur.pickParty(app, supplier);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2.5);
  return app.page.locator(`xpath=${PENDING_WIN}`).isVisible().catch(() => false);
}

/** Text of the open pending order window ('' when none is open). */
async function pendingText(app: App): Promise<string> {
  return ((await app.page.locator(`xpath=${PENDING_WIN}`).first().innerText({ timeout: 2000 }).catch(() => '')) || '').replace(/\s+/g, ' ');
}

/** In the pending order window: select order `no` (its Order No. cell + Space, as TC_CPUR_100). */
async function tickOrder(app: App, no: string): Promise<void> {
  await app.click(`xpath=${PENDING_WIN}//div[@role="row"][@row-index][contains(.,"${no}")]//div[@col-id="entryNo"]`, { insideModal: true, note: `Order ${no}` });
  await app.press('Space', { note: 'Select the order' });
  await app.sleep(1.5);
}

/** Bill of `supplier` loading order `no` (Pending Order Item: F10), line 1 qty set to `qty`, saved. */
async function billFromOrder(app: App, supplier: string, inv: string, no: string, qty: number): Promise<void> {
  const opened = await billHeaderFor(app, supplier, inv);
  if (!app.failed) expect(opened, 'the pending order window opens').toBe(true);
  await tickOrder(app, no);
  await app.press('F10', { note: 'Save' });
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  await app.press('F10', { note: 'Pending Order Item: Save' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: `${ITEM} loaded from ${no}` });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Line 1: Qty' });
  await app.press('Enter', { optional: true, note: 'Edit the Qty cell' });
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !app.failed && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  if (!app.failed) expect(await toasts(), `bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
}

/**
 * Report > Inventory Report > Purchase Reports > Pending Order (route /report/pendingPurchaseorder, Status select
 * #StatusTypes: backend/knowledge/purchase.yaml). TODO live: the menu words, the print type and Report Type selects and
 * the party 'Dropdown' window are taken from the sheet's words. Returns the text of the report rows.
 */
async function pendingOrderReport(app: App, supplier: string, status: 'Pending' | 'Close'): Promise<string[]> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report' });
  await app.waitText('Combined Report', { optional: true });
  await app.clickText('Inventory Report', { note: "'Inventory Report' tab" });
  await app.sleep(1.5);
  await app.click('xpath=(//*[normalize-space()="Purchase Reports"]/following::*[normalize-space()="Pending Order"])[1]', { note: "Purchase Reports > 'Pending Order'" });
  await app.sleep(3);
  if (!app.failed) expect(app.page.url(), 'the purchase Pending Order report').toContain('/report/pendingPurchaseorder');
  // Period This Year and Type Purchase Order are the defaults of the screen (sheet: auto-picked)
  await app.select('#StatusTypes', status, { note: `Status: ${status}` });
  await app.select('xpath=(//select[not(@id="StatusTypes")][option[normalize-space()="All"]])[1]', 'All', { optional: true, note: 'print type: All' });
  await app.clickText('Dropdown', { note: "Click 'Dropdown'" });
  await app.sleep(2);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox" or contains(@placeholder,"Search")]', supplier, { optional: true, insideModal: true, note: `Search ${supplier}` });
  await app.sleep(2);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="row"][contains(.,"${supplier}")]//span[contains(@class,"checkbox")]`, { insideModal: true, note: `Tick ${supplier}` });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[translate(normalize-space(),"ok","OK")="OK"]', { insideModal: true, note: 'Ok' });
  await app.sleep(1.5);
  await app.select('xpath=(//select[option[normalize-space()="Detailed"]])[1]', 'Detailed', { note: 'Report Type: Detailed' });
  await app.click('xpath=(//button[translate(normalize-space(),"ok","OK")="OK"])[last()]', { note: 'Ok' });
  await app.sleep(5);
  const rows = await app.page.evaluate(() => {
    const by: Record<string, string> = {};
    (document.querySelectorAll('.ag-row[row-index]') as NodeListOf<HTMLElement>).forEach((r) => {
      if (r.closest('ngb-modal-window')) return;
      const k = `${[...document.querySelectorAll('.ag-root')].indexOf(r.closest('.ag-root') as Element)}:${r.getAttribute('row-index')}`;
      by[k] = `${by[k] || ''} ${(r.innerText || '').replace(/\s+/g, ' ')}`.trim();
    });
    return Object.values(by).filter((t) => t);
  }).catch(() => [] as string[]);
  const heads = await app.page.locator('.ag-header-cell').allInnerTexts().catch(() => [] as string[]);
  await app.note(`Pending Order report (${status}): headers ${JSON.stringify(heads.map((h) => h.trim()).filter((h) => h))}; rows ${JSON.stringify(rows).slice(0, 1500)}`);
  return rows;
}

/** Report header texts of the open report. */
async function reportHeads(app: App): Promise<string[]> {
  return (await app.page.locator('.ag-header-cell').allInnerTexts().catch(() => [] as string[])).map((h) => h.trim()).filter((h) => h);
}

/** Clean-up: delete every order of `supplier` (row menu -> Delete -> Yes; all optional; purchase/TC_CPUR_100). */
async function deleteOrders(app: App, supplier: string): Promise<void> {
  await orderList(app);
  await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  for (let i = 0; i < 4 && (await app.page.locator(`xpath=${ORDER_ROWS(supplier)}`).count()); i++) {
    await app.click(`xpath=${ORDER_ROWS(supplier)}[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
    await app.click(`xpath=${ORDER_ROWS(supplier)}[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true });
  }
}
const shows = (r: string, n: string) => new RegExp(`(^|\\s)${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(r);
// ---------------------------------------------------------------- end of local helpers

test("Close a pending purchase order → Purchase > Order → the order → Close order, Yes → Closed in the list → Bill (+) of the supplier: not in 'Pending Purchase Orders' → Pending Order report Status Close lists it → a converted order cannot be closed",
  { tag: ['@TC_CPUR_112', '@p2', '@purchase', '@order'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_112', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR112');
  const stamp = Date.now().toString().slice(-7);
  const invV = `QA-PB-${stamp}-V`;
  const invX = `QA-PB-${stamp}-X`;
  let P = '';
  let V = '';
  let billMade = false;

  try {
    await test.step('Data: a pending purchase order of the supplier (nothing converted)', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Purchase Order = Yes');
      await app.setSetting('Load Pending Orders #2 = Selection', { note: 'Load Pending Orders (purchase) = Selection (put back after the test)' });
      await td.ensureItem(app, ITEM);
      await newSupplier(app, sup);
      P = await purchaseOrder(app, sup, 10, 100);
    });

    await test.step("1-2. Open Purchase > Order; the 'Purchase Order' list opens; search the pending order number and select the row", async () => {
      await orderList(app);
      const t = await orderRowText(app, P);
      await app.note(`Order ${P} before: ${t}`);
      if (!app.failed) expect(t, `order ${P} is in the list`).not.toBe('');
    });

    await test.step('3. Use the Close order action of the row and confirm Yes', async () => {
      const c = await closeOrder(app, P);
      if (!app.failed) expect(c.offered, 'the row offers a Close order action').toBe(true);
    });

    await test.step('4. Read the status shown for the order', async () => {
      await orderList(app);
      const t = await orderRowText(app, P);
      await app.note(`Order ${P} after close: ${t}`);
      await app.screenshot('TC_CPUR_112_closed');
      if (!app.failed) expect(t, 'Order shows as Closed in the list').toMatch(/Close/i);
    });

    await test.step("5-6. Open Purchase > Bill (+), pick the supplier, type an Invoice No., Enter; look at the 'Pending Purchase Orders' window", async () => {
      const opened = await billHeaderFor(app, sup, invX);
      const text = opened ? await pendingText(app) : '';
      await app.note(`Pending order window: ${opened ? text : '(not opened: the supplier has no pending order)'}`);
      await app.screenshot('TC_CPUR_112_pending');
      if (!app.failed) expect(opened && shows(text, P), `the closed order ${P} is not offered in the 'Pending Purchase Orders' window`).toBe(false);
    });

    await test.step('7. Esc without saving; open Report > Inventory Report > Pending Order with Status = Close', async () => {
      await pur.leaveBill(app);
      const rows = await pendingOrderReport(app, sup, 'Close');
      await app.screenshot('TC_CPUR_112_report');
      if (!app.failed) expect(rows.some((r) => shows(r, P)), `Pending Order report with Status Close lists ${P}`).toBe(true);
    });

    await test.step('Expected 4: a Converted order cannot be closed', async () => {
      V = await purchaseOrder(app, sup, 10, 100);
      await billFromOrder(app, sup, invV, V, 10);
      if (!app.failed) billMade = true;
      await orderList(app);
      const before = await orderRowText(app, V);
      const c = await closeOrder(app, V);
      await orderList(app);
      const after = await orderRowText(app, V);
      await app.note(`Converted order ${V}: before '${before}', after '${after}', close offered ${c.offered}, said '${c.said}'`);
      await app.screenshot('TC_CPUR_112_converted');
      if (!app.failed) expect(after, `the converted order ${V} is not shown as Closed in the list`).not.toMatch(/Close/i);
      // the row of a converted order may leave the list: the report's Close status is read as well
      const closed = await pendingOrderReport(app, sup, 'Close');
      if (!app.failed) expect(closed.some((r) => shows(r, V)), `the converted order ${V} is not in the report's Close status`).toBe(false);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (billMade) await pur.deleteBill(app, invV);
      await deleteOrders(app, sup);
      await os.home(app);
    });
  }
});
