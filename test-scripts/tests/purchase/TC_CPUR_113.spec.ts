// TC_CPUR_113: An order of another tax type cannot be loaded into a purchase bill   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: a fresh supplier QA_Sup_CPUR113_<time> and its purchase order (QA_Item_GST12 10 x 100) saved with an
//   interstate Purchase Type. The bill (QA-PB-<time>) is left with Esc. Clean-up: the order is deleted.
// Data notes: the sheet names QA_Supplier; a fresh supplier makes this run's order the only one of that party.
//   The two purchase types (local GST and interstate IGST) are taken from the Purchase Type list by their names
//   (interstate: a name with 'inter', 'IGST' or 'central'; local: another name with 'local' or 'GST'); when the list
//   does not have both, the test fails (missing master data the script cannot make). Company QA GST Billing General.
//   The local Purchase Type is set in the bill right after the party, before Invoice No.: the pending order window
//   opens on the Invoice Date's Enter, so the sheet's step 6 is done before its step 5 there.
// Settings: 'Purchase Order' = Yes and 'Load Pending Orders' (purchase row '#2') = Selection (purchase/TC_CPUR_100;
//   app.setSetting, put back by the teardown); window setting 'Ask Purchase Type at the time of Billing?' = Yes in the
//   Purchase Order and Purchase Bill windows (app.formSetting), each read first (crUi.readFormSetting) and set back.
// Expected text: 'You can select tax type only ' + the local type's name (codekb: global.ts:19376).
// Destructive: yes (supplier and one order made; the order deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as crUi from '../../lib/crUi';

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
const PT = 'Ask Purchase Type at the time of Billing?';
const INTER = /inter|igst|central/i;
const LOCAL = /local|gst/i;

/** The rows of the Purchase Type list (field + Space): first cell (the name) and the whole row text; the list stays open. */
async function typeRows(app: App): Promise<{ name: string; text: string }[]> {
  await app.click(TYPE_BOX, { note: 'Purchase Type field' });
  await app.press('Space', { note: 'Open the Purchase Type list' });
  await app.sleep(2);
  const rows = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [] as { name: string; text: string }[];
    const by: Record<string, string[]> = {};
    (m.querySelectorAll('.ag-row[row-index]') as NodeListOf<HTMLElement>).forEach((r) => {
      const k = r.getAttribute('row-index')!;
      by[k] = by[k] || [];
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) by[k].push(t);
      });
    });
    return Object.values(by).filter((c) => c.length).map((c) => ({ name: c[0], text: c.join(' | ') }));
  }).catch(() => [] as { name: string; text: string }[]);
  await app.note(`Purchase Type list: ${JSON.stringify(rows)}`);
  return rows;
}

/** Purchase Type of the open window = the first listed type whose row matches `want` (and not `not`). Returns its name. */
async function setType(app: App, want: RegExp, not?: RegExp): Promise<string> {
  const rows = await typeRows(app);
  const hit = rows.find((r) => want.test(r.text) && !(not && not.test(r.text)));
  if (!app.failed) expect(hit, `the Purchase Type list has a type matching ${want}${not ? ` and not ${not}` : ''}`).toBeTruthy();
  if (!hit) return '';
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index][.//div[@col-id][normalize-space()="${hit.name}"]]`, { insideModal: true, note: `Purchase Type ${hit.name}` });
  await app.press('Enter');
  await app.sleep(1.5);
  return hit.name;
}

/** Open a new purchase order / bill window with its party list closed (to reach the Settings icon). */
async function newWindow(app: App, kind: 'Order' | 'Bill'): Promise<void> {
  if (kind === 'Order') { await orderList(app); await app.press('F2', { note: 'Create / F2' }); await app.waitText('Select Party'); }
  else await pur.newPurchaseBill(app);
  await app.press('Escape', { ifText: 'Select Party', note: 'Close the party list to reach the Settings icon' });
  await app.sleep(1);
}
// ---------------------------------------------------------------- end of local helpers

test('An order of another tax type cannot be loaded into a purchase bill → order with interstate Purchase Type → Bill (+) with local Purchase Type → tick the order → warning "You can select tax type only <local type>" → order stays unticked and not loaded',
  { tag: ['@TC_CPUR_113', '@p2', '@purchase', '@order', '@purchase-type'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_113', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR113');
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  const orig: { Order: string; Bill: string } = { Order: '', Bill: '' };
  const now: { Order: string; Bill: string } = { Order: '', Bill: '' };
  let order = '';
  let interName = '';
  let localName = '';

  try {
    await test.step("Settings: Purchase Bill and Purchase Order window Settings > Advance Setting > 'Ask Purchase Type at the time of Billing?' = Yes", async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Purchase Order = Yes');
      await app.setSetting('Load Pending Orders #2 = Selection', { note: 'Load Pending Orders (purchase) = Selection (put back after the test)' });
      await td.ensureItem(app, ITEM);
      await newSupplier(app, sup);
      for (const kind of ['Order', 'Bill'] as const) {
        await newWindow(app, kind);
        if (!app.failed) {
          orig[kind] = await crUi.readFormSetting(app.page, PT);
          now[kind] = orig[kind];
          await app.note(`${kind} window: ${PT} was '${orig[kind]}'`);
        }
        await app.formSetting(`${PT} = Yes`);
        if (!app.failed) now[kind] = 'Yes';
        await pur.leaveBill(app);
      }
    });

    await test.step('1. Create the order with Purchase Type = interstate (Purchase > Order (+), the supplier, QA_Item_GST12, Save)', async () => {
      order = await purchaseOrder(app, sup, 10, 100, async () => {
        interName = await setType(app, INTER);
      });
      await app.note(`Order ${order} saved with Purchase Type '${interName}'`);
    });

    await test.step("2-4. Open Purchase > Bill (+); in 'Select Party' pick the supplier, Enter; 'Start Manual Entry' when asked", async () => {
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, sup);
      await app.assertValue('[formcontrolname="ledgerName"]', sup);
    });

    await test.step('6. Set Purchase Type = local GST in the bill', async () => {
      localName = await setType(app, LOCAL, INTER);
      await app.note(`Bill Purchase Type '${localName}'`);
    });

    await test.step('5. In Invoice No. type a new number and press Enter; keep today\'s date and press Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=${PENDING_WIN}`, { note: "the 'Pending Purchase Orders' window opens" });
    });

    await test.step("7-8. In 'Pending Purchase Orders' tick the interstate order; read the warning and look at the tick box", async () => {
      const toasts = os.watchToasts(app);
      await tickOrder(app, order);
      await app.sleep(1);
      const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`;
      await app.note(`After ticking ${order}: ${said}`);
      await app.screenshot('TC_CPUR_113_warning');
      const row = app.page.locator(`xpath=${PENDING_WIN}//div[@role="row"][@row-index][contains(.,"${order}")]`).first();
      const cls = (await row.getAttribute('class', { timeout: 3000 }).catch(() => '')) || '';
      const box = row.locator('input[type="checkbox"]').first();
      const checked = (await box.count()) ? await box.isChecked().catch(() => false) : false;
      if (!app.failed) {
        expect(said, `Warning 'You can select tax type only ${localName}'`).toMatch(new RegExp(`You can select tax type only\\s*${localName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'));
        expect(/ag-row-selected/.test(cls) || checked, 'the order stays unticked').toBe(false);
      }
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'OK on the warning (when it is a window)' });
      await app.press('Escape', { optional: true, note: 'Close the pending order window' });
      await app.sleep(1.5);
      await app.assertNotVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: 'the order is not loaded into the bill' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      for (const kind of ['Order', 'Bill'] as const) {
        if (orig[kind] && now[kind] !== orig[kind]) {
          await newWindow(app, kind);
          await app.formSetting(`${PT} = ${orig[kind]}`);
          await pur.leaveBill(app);
        }
      }
      await deleteOrders(app, sup);
      await os.home(app);
    });
  }
});
