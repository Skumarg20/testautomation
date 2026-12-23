// TC_CPUR_189: Re-order on Shortage Basis - shortage 1,100, closing 400 gives 700   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_189_<time> (testData.ensureItem: PCS, Company Others) with a
// Shortage quantity of 1,100 and a current stock of 400 PCS (one purchase of 400 at 10 from a NEW supplier
// QA_Supplier_CPUR_189_<time>). Expected 700 = 1,100 - 400 (careportal 299621).
// Data notes: company QA GST Billing General (os.COMPANY). The report's 'Re-order Based on' is company-wide: its value before
// the test is read and set back in the finally.
// QUESTION: where the item's Shortage quantity is entered is UNVERIFIED in the sheet; the Item List button 'Shortage Qty (*)'
// #btnShortQty (backend/knowledge/inventory.yaml) is used and the quantity typed in the first box of the window it opens.
// QUESTION: the Order by 'Company Wise' company picker is not recorded: the item's company 'Others' is typed / picked by text.
// Destructive: creates an item, a supplier and a purchase bill, marks the item short; changes the Re-order setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as rs from '../../lib/outstandingReportSteps';

// ---- item, purchase and sale steps for a NEW item (local: the lib sale steps are fixed to QA_Item_Exempt at rate 50).
// Purchase: lib/purchaseSteps.ts + lib/testData.ts (as testData.buyBatch, live 15-Dec-2026); sale: the steps of
// os.saleBill / os.itemLine (live 11-Dec-2026) with the item and the rate typed.

/** Purchase bill of `qty` x `item` at `rate` from `supplier` (created when missing); Invoice No. `inv`. */
async function buy(app: App, supplier: string, inv: string, item: string, qty: number, rate: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.failed) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
  }
  await pur.itemLine(app, 0, item, qty, 0, rate, 200);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** In the open bill / return: line 1 = `qty` x `item` at `rate` (typed). */
async function itemLineAt(app: App, item: string, qty: number, rate: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Take the batch (batch-wise company only)' });
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await setQtyRate(app, qty, rate);
}

/** Qty and Rate of line 1 (select all, type, Enter); Disc empty; a loss alert answered Yes. */
async function setQtyRate(app: App, qty: number, rate: number): Promise<void> {
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'Loss', note: 'Loss alert: Yes (when shown)' });
}

/** Credit sale bill of `qty` x `item` at `rate` for `party` (`create`: the party is made first). Returns the Bill No. */
async function sell(app: App, party: string, create: boolean, item: string, qty: number, rate: number): Promise<string> {
  await os.newSaleBill(app);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await itemLineAt(app, item, qty, rate);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}
// ---- end of item, purchase and sale steps

// ---- Re-order report steps (local). Route /report/reorder (ReorderItemComponent, backend/knowledge/inventory.yaml:955;
// reorder.component.ts route /reorder, Modules/report.module.ts:171). The report's Settings icon opens the reorder settings
// (ControlRoom/reorder.setting.ts: reorderBasedOn ...), saved company-wide; they are put back in the test's finally.
// QUESTION: none of the Re-order screen controls is recorded: the Settings icon, its 'Re-order Based on' select, the
// filters and the grid are found by caption / title / header text.
const LASTW = '(//ngb-modal-window)[last()]';
const SETTINGS_ICON = 'xpath=(//*[@title="Settings" or @title="Setting" or @ngbtooltip="Settings" or contains(@class,"fa-cog") or contains(@class,"fa-gear")][not(ancestor::ngb-modal-window)])[1]';
const BASED_ON = `xpath=(${LASTW}//*[contains(translate(normalize-space(text()),"REODRBASN-","reodrbasn "),"reorder based") or contains(translate(normalize-space(text()),"REODRBASN-","reodrbasn "),"re order based")]/following::select[1])[1]`;

/** Report (Combined Report) > 'Inventory Report' tab > 'Re-order'. */
async function reorderPage(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('report');
  await app.clickText('Inventory Report', { note: 'Inventory Report tab' });
  await app.sleep(1.5);
  await app.clickText('Re-order', { note: "'Re-order'" });
  await app.sleep(4);
  if (!/reorder/i.test(app.page.url())) {
    await app.goto('/report/reorder');
    await app.sleep(4);
  }
}

/** Settings icon -> 'Re-order Based on' = the option containing `want` (Order By / company when given) -> save. Returns the value it had. */
async function reorderBasedOn(app: App, want: string, orderBy?: string): Promise<string> {
  await app.click(SETTINGS_ICON, { note: 'Settings icon of the Re-order report' });
  await app.sleep(2);
  const sel = app.page.locator(BASED_ON).first();
  const before = (await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text || '').catch(() => '')).trim();
  const opt = await sel.evaluate((e, w) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())
    .find((t) => t.toLowerCase().includes(String(w).toLowerCase())) || '', want).catch(() => '');
  await app.select(BASED_ON, opt || want, { insideModal: true, note: `Re-order Based on = ${opt || want} (was ${before || '?'})` });
  if (orderBy) {
    await app.select(`xpath=(${LASTW}//*[starts-with(normalize-space(text()),"Order")]/following::select[1])[1]`, orderBy, { optional: true, insideModal: true, note: `Order by ${orderBy}` });
  }
  await app.sleep(1);
  await app.click(`xpath=(${LASTW}//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update") or normalize-space()="OK" or normalize-space()="Ok"])[1]`, { optional: true, insideModal: true, note: 'Save the settings' });
  await app.sleep(2);
  await app.click(`xpath=(${LASTW}//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"])[1]`, { optional: true, insideModal: true, note: 'Confirm (when asked)' });
  await app.press('Escape', { optional: true, ifText: 'Based', note: 'Close Settings' });
  await app.sleep(2);
  return before;
}

/** 'Reorder Days for' = `days`, Enter (reloads the grid). */
async function reorderDays(app: App, days: number): Promise<void> {
  const box = 'xpath=(//*[starts-with(normalize-space(text()),"Reorder Days") or starts-with(normalize-space(text()),"Re-order Days")]/following::input[1])[1]';
  await app.press('Control+a', { target: box });
  await app.fill(box, days, { note: `Reorder Days for ${days}` });
  await app.press('Enter', { target: box });
  await app.sleep(4);
}

/** Generate the report (Enter / Show) and read its grid. */
async function generate(app: App, shot: string): Promise<rs.Grid> {
  await app.click('xpath=(//button[normalize-space()="Show" or contains(normalize-space(),"Show (Enter)") or normalize-space()="Generate" or normalize-space()="OK"][not(ancestor::ngb-modal-window)])[1]', { optional: true, timeoutMs: 4000, note: 'Show (Enter)' });
  await app.press('Enter', { optional: true, unlessText: 'Re-order Qty', note: 'Enter: generate' });
  await app.sleep(5);
  const g = await rs.readGrid(app);
  await app.screenshot(shot);
  await app.note(`Re-order grid: ${JSON.stringify(g.heads)}; ${g.rows.length} rows`);
  return g;
}

/** Search the item in the report (its search box) and return its row, if listed. */
async function itemRow(app: App, g: rs.Grid, item: string): Promise<rs.GridRow | undefined> {
  let row = g.rows.find((r) => Object.values(r).some((v) => v.trim() === item));
  if (!row) {
    await app.fill('input#SearchBox >> visible=true', item, { optional: true, note: `Search ${item}` });
    await app.sleep(2.5);
    row = (await rs.readGrid(app)).rows.find((r) => Object.values(r).some((v) => v.trim() === item));
  }
  return row;
}

/** The re-order quantity of a row (header 'Re-order Qty' / 'Reorder Qty' / 'Order Qty'). */
const reorderQty = (row: rs.GridRow): number => {
  const k = Object.keys(row).find((h) => !h.startsWith('col:') && /re-?\s*order\s*q|order\s*q/i.test(h));
  return k ? os.num(row[k]) : NaN;
};
// ---- end of Re-order report steps

/** Item List -> the item -> 'Shortage Qty (*)' -> quantity `qty` -> save. */
async function setShortage(app: App, item: string, qty: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]//div[@col-id="Product"]`, { note: `Select ${item}` });
  await app.sleep(1);
  await app.click('#btnShortQty', { note: 'Shortage Qty (*)' });
  await app.sleep(2);
  const box = `xpath=((//ngb-modal-window)[last()]//input[not(@type="checkbox") and not(@type="radio") and not(@id="SearchBox")])[1]`;
  await app.press('Control+a', { target: box });
  await app.fill(box, qty, { insideModal: true, note: `Shortage quantity ${qty}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
  await app.click('xpath=((//ngb-modal-window)[last()]//button[contains(normalize-space(),"Save") or normalize-space()="OK" or normalize-space()="Ok"])[1]', { optional: true, insideModal: true, note: 'Save' });
  await app.sleep(2);
  await os.home(app);
}

test('Re-order on Shortage Basis - shortage 1,100, closing 400 gives 700',
  { tag: ['@TC_CPUR_189', '@p2', '@reports', '@reorder'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_189', createsData: true });
  const item = os.freshName('QA_Item_CPUR_189');
  const supplier = os.freshName('QA_Supplier_CPUR_189');
  const inv = os.freshName('QA189').replace('_', '');
  let before = '';
  let g: rs.Grid = { heads: [], rows: [] };

  try {
    await test.step('Precondition: test item with Shortage quantity 1100 defined and current stock 400 PCS', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, item);
      await buy(app, supplier, inv, item, 400, 10);
      expect(await td.itemStock(app, item), 'current stock 400 PCS').toBe(400);
      await setShortage(app, item, 1100);
    });

    await test.step("1. Open Report (Combined Report) > 'Inventory Report' tab > 'Re-order'", async () => {
      await reorderPage(app);
    });

    await test.step("2-4. Click the 'Settings' icon of the Re-order report; set 'Re-order Based on' = 'Shortage Basis'; set 'Order by' = 'Company Wise' and select the item's company", async () => {
      before = await reorderBasedOn(app, 'Shortage', 'Company Wise');
      // the item's company is 'Others' (testData.ensureItem)
      await app.click('xpath=(//*[starts-with(normalize-space(text()),"Company") or starts-with(normalize-space(text()),"Agency")]/following::input[1])[1]', { optional: true, note: 'Company filter' });
      await app.sleep(1.5);
      await app.click('xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"] | //*[@role="option"][normalize-space()="Others"])[1]', { optional: true, note: "Company 'Others'" });
      await app.press('Enter', { optional: true, ifText: 'Select', note: 'Take the company' });
      await app.sleep(1.5);
    });

    await test.step('5. Close Settings and generate the report', async () => {
      g = await generate(app, 'TC_CPUR_189');
    });

    await test.step('6. Read the Re-order quantity of the test item', async () => {
      const row = await itemRow(app, g, item);
      expect(row, `${item} is in the report`).toBeTruthy();
      expect(reorderQty(row!), 'Re-order quantity = 700 (Shortage 1100 - Closing 400)').toBe(700);
    });
  } finally {
    await app.cleanup(async () => {
      if (!before) return;
      await reorderPage(app);
      await reorderBasedOn(app, before);
      await os.home(app);
    });
  }
});
