// TC_CPUR_191: Re-order report filters (Order By, Item, Category, Reorder Days) and default formula Sale Basis   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_191_<time> bought 10 at 50 and sold 8 at 60 today (new
// supplier and debtor), so the report has an item with sales.
// Data notes: company QA GST Billing General (os.COMPANY). Control Room setting 280 'Reorder Based On' is left untouched
// (default 0 = Sale Basis, MargApp ControlRoomAndUserPower.cs:1346-1369); this test changes no setting. Filters from the
// code KB (system-kb report.md Inventory: Order By, Item, Reorder Formula, Reorder Days for, Place Order, Category);
// API reorder/getreport (reorder.component.ts:756) - a reload is proven by that request.
// QUESTION: the filter controls and the Category picker are not recorded (found by caption); the category shown in each grid
// row is read from a 'Category' column, when the grid has one.
// Destructive: creates an item, a supplier, a party, a purchase and a sale bill in the QA company (left there).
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

const control = (label: string, tag = 'select') => `xpath=(//*[starts-with(normalize-space(text()),"${label}")][not(ancestor::ngb-modal-window)]/following::${tag}[1])[1]`;
/** Text shown by a filter control (selected option, or the box value). */
async function shown(app: App, label: string): Promise<string> {
  for (const tag of ['select', 'input']) {
    const v = await app.page.locator(control(label, tag)).first().evaluate((e) => (e instanceof HTMLSelectElement ? e.selectedOptions[0]?.text : (e as HTMLInputElement).value) || '').catch(() => '');
    if (v.trim()) return v.trim();
  }
  return '';
}

test('Re-order report filters (Order By, Item, Category, Reorder Days) and default formula Sale Basis',
  { tag: ['@TC_CPUR_191', '@p3', '@reports', '@reorder'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_191', createsData: true });
  const item = os.freshName('QA_Item_CPUR_191');
  const supplier = os.freshName('QA_Supplier_CPUR_191');
  const party = os.freshName('QA_Party_CPUR_191');

  await test.step("Precondition: Control Room setting 280 'Reorder Based On' untouched (default 0 = Sale Basis); some items with sales", async () => {
    await app.useCompany(os.COMPANY);
    await td.ensureItem(app, item);
    await buy(app, supplier, os.freshName('QA191').replace('_', ''), item, 10, 50);
    await sell(app, party, true, item, 8, 60);
  });

  await test.step("1. Open Report > 'Inventory Report' tab > 'Re-order'", async () => {
    await reorderPage(app);
    await app.screenshot('TC_CPUR_191_open');
  });

  await test.step("2. Read the 'Reorder Formula' value before changing anything", async () => {
    const f = await shown(app, 'Reorder Formula');
    await app.note(`Reorder Formula: '${f}'`);
    expect(f, 'default formula is Sale Basis').toMatch(/sale/i);
  });

  await test.step('3. Check the filter fields: Order By, Item, Category, Reorder Formula, Reorder Days for', async () => {
    for (const f of ['Order By', 'Item', 'Category', 'Reorder Formula', 'Reorder Days for']) {
      await app.assertVisible(`xpath=(//*[starts-with(normalize-space(text()),"${f}")][not(ancestor::ngb-modal-window)])[1]`, { note: `filter '${f}' is present` });
    }
  });

  await test.step("4. Open 'Order By' and note the options", async () => {
    const opts = await app.page.locator(control('Order By')).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
    await app.note(`Order By options: ${JSON.stringify(opts)}`);
    expect(opts.some((o) => /company\s*wise/i.test(o)), 'Order By offers Company Wise').toBe(true);
    expect(opts.some((o) => /supplier\s*wise/i.test(o)), 'Order By offers Supplier Wise').toBe(true);
  });

  await test.step('5. Pick one Category and press Enter', async () => {
    const reloaded = app.page.waitForResponse((r) => /reorder\/getreport/i.test(r.url()), { timeout: 30000 }).then(() => true, () => false);
    await app.click(control('Category', 'input'), { note: 'Category' });
    await app.press('Space', { optional: true, unlessText: 'Category List', note: 'Open the category list' });
    await app.sleep(2);
    const cat = ((await app.page.locator('xpath=((//ngb-modal-window)[last()]//div[@role="row"][@row-index="0"]//div[@col-id])[last()]').innerText().catch(() => '')) || '').trim();
    await app.click('xpath=((//ngb-modal-window)[last()]//div[@role="row"][@row-index="0"]//div[@col-id])[1]', { insideModal: true, note: `Category ${cat}` });
    await app.press('Enter', { note: 'Enter' });
    await app.sleep(4);
    expect(await reloaded, 'the grid reloads for the category').toBe(true);
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CPUR_191_category');
    const catKey = Object.keys(g.rows[0] ?? {}).find((h) => !h.startsWith('col:') && /^category/i.test(h));
    // QUESTION: without a Category column the category of each row cannot be read on the screen
    expect(catKey, 'the grid shows each item\'s category').toBeTruthy();
    const others = g.rows.filter((r) => r[catKey!] && r[catKey!].trim() !== cat);
    expect(others.map((r) => r[catKey!]), `the Category filter shows only ${cat}'s items`).toEqual([]);
  });

  await test.step("6. Change 'Reorder Days for' to 15 and press Enter", async () => {
    const reloaded = app.page.waitForResponse((r) => /reorder\/getreport/i.test(r.url()), { timeout: 30000 }).then(() => true, () => false);
    await reorderDays(app, 15);
    expect(await reloaded, 'changing Reorder Days reloads the grid').toBe(true);
    expect(await shown(app, 'Reorder Days'), 'Reorder Days for is 15').toBe('15');
  });

  await test.step("7. Look for the 'Place Order' button", async () => {
    await app.assertVisible('xpath=(//button[contains(normalize-space(),"Place Order")])[1]', { note: "'Place Order' button is visible" });
  });

  await os.home(app);
});
