// TC_CPUR_111: Pending Order report: Status Pending lists pending and partly converted orders, Status Close the closed one   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: a fresh supplier QA_Sup_CPUR111_<time> and three purchase orders of it, QA_Item_GST12 10 x 100 each:
//   A stays pending; B partly converted (bill QA-PB-<time> loads B and takes 4 of its 10); C closed with the row's Close
//   action. Clean-up: the bill, then all orders of the supplier are deleted (every step optional); the supplier stays.
// Data notes: the sheet names QA_Supplier; a fresh supplier makes the report rows of this run the only ones of that
//   party. "Partly converted" is made by loading the order into a bill and lowering the bill's quantity to 4.
//   Company QA GST Billing General (os.COMPANY).
// Settings: 'Purchase Order' = Yes and 'Load Pending Orders' (purchase row '#2') = Selection, as purchase/TC_CPUR_100;
//   app.setSetting: put back by the teardown.
// TODO live: the report screen (menu words, the party 'Dropdown' window, the print type / Report Type selects) and the
//   order list's Close action (UNVERIFIED in the sheet: any row-menu entry with the word 'close').
// Destructive: yes (supplier, three orders and one bill made; orders and bill deleted again).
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
/** Does report row text `r` show order no. `n` as a whole word? */
const shows = (r: string, n: string) => new RegExp(`(^|\\s)${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(r);
// ---------------------------------------------------------------- end of local helpers

test('Pending Order report: Status Pending lists pending and partly converted orders, Status Close the closed one → three orders (pending, partly converted, closed) → Report > Inventory Report > Pending Order → Pending: pending + partial, Status column → Close: only the closed one',
  { tag: ['@TC_CPUR_111', '@p2', '@purchase', '@order', '@report'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_111', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR111');
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  const no = { A: '', B: '', C: '' };
  let billMade = false;
  let pendingRows: string[] = [];

  try {
    await test.step('Data: three purchase orders of the supplier: one pending, one partly converted, one closed', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Purchase Order = Yes');
      await app.setSetting('Load Pending Orders #2 = Selection', { note: 'Load Pending Orders (purchase) = Selection (put back after the test)' });
      await td.ensureItem(app, ITEM);
      await newSupplier(app, sup);
      no.A = await purchaseOrder(app, sup, 10, 100);
      no.B = await purchaseOrder(app, sup, 10, 100);
      no.C = await purchaseOrder(app, sup, 10, 100);
      await app.note(`Orders: pending ${no.A}, partly converted ${no.B}, closed ${no.C}`);
      if (!app.failed) expect(new Set([no.A, no.B, no.C]).size, 'three different order numbers').toBe(3);
      await billFromOrder(app, sup, inv, no.B, 4);
      if (!app.failed) billMade = true;
      await orderList(app);
      const c = await closeOrder(app, no.C);
      if (!app.failed) expect(c.offered, 'the order list offers a Close action for a pending order').toBe(true);
    });

    await test.step("1-7. Report > Inventory Report > Purchase Reports > Pending Order; This Year, Purchase Order; Status Pending, print type All; Dropdown: the supplier, Ok; Report Type Detailed, Ok; read the rows and columns", async () => {
      pendingRows = await pendingOrderReport(app, sup, 'Pending');
      await app.screenshot('TC_CPUR_111_pending');
      const has = (n: string) => pendingRows.some((r) => shows(r, n));
      if (!app.failed) {
        expect(has(no.A), `Pending: the pending order ${no.A} is listed`).toBe(true);
        expect(has(no.B), `Pending: the partly converted order ${no.B} is listed`).toBe(true);
        expect(has(no.C), `Pending: the closed order ${no.C} is not listed`).toBe(false);
        expect(await reportHeads(app), 'a Status column is shown').toEqual(expect.arrayContaining([expect.stringMatching(/^Status$/i)]));
      }
    });

    await test.step('8. Go back, set Status = Close, Ok, and read the rows', async () => {
      const rows = await pendingOrderReport(app, sup, 'Close');
      await app.screenshot('TC_CPUR_111_close');
      const mine = rows.filter((r) => [no.A, no.B, no.C].some((n) => shows(r, n)));
      if (!app.failed) {
        expect(mine.some((r) => shows(r, no.C)), `Close: the closed order ${no.C} is listed`).toBe(true);
        expect(mine.filter((r) => shows(r, no.A) || shows(r, no.B)), 'Close: only the closed order is listed').toEqual([]);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (billMade) await pur.deleteBill(app, inv);
      await deleteOrders(app, sup);
      await os.home(app);
    });
  }
});
