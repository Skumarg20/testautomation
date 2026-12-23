// TC_CPUR_192: Place Order from the Re-order report creates a purchase order for the suggested items   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: two NEW items QA_ItemA_CPUR_192_<time> and QA_ItemB_CPUR_192_<time> (testData.ensureItem),
// each bought 10 at 50 from a NEW supplier QA_Supplier_CPUR_192_<time> and sold 8 at 60 today to a NEW debtor, so both are
// suggested on Sale Basis (stock 2 < sold 8). 'Re-order Based on' = Sale Basis for the run (company-wide; its value before is
// set back in the finally).
// Data notes: company QA GST Billing General (os.COMPANY). The sheet's supplier QA_Supplier_Reg is replaced by the new supplier
// the items were bought from (QUESTION: whether a supplier picker is shown at all is UNVERIFIED in the sheet). Purchase >
// Order list by the side menu (lib/purchaseSteps.ts purchaseMenu). Every request to wa.me / WhatsApp / mail sharing is
// aborted and the share window is closed without sending.
// QUESTION: the grid tick boxes, the multiplier box (formcontrolname ReorderFormulaMultiple) and the Place Order flow are not recorded.
// Destructive: creates two items, a supplier, a party, purchases, sale bills and ONE purchase order (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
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

const SHARE = /wa\.me|whatsapp|api\.whatsapp|sendmail|send-mail|email\/send/i;

/** Tick the grid row of `item` (the row's check box, found by its row-index across the pinned / centre parts). */
async function tick(app: App, item: string): Promise<void> {
  const idx = await app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id][normalize-space()="${item}"]])[1]`).getAttribute('row-index', { timeout: 8000 }).catch(() => null);
  if (idx === null) throw new Error(`${item} has no row in the Re-order grid`);
  await app.click(`xpath=(//div[@role="row"][@row-index="${idx}"]//*[@type="checkbox" or contains(@class,"ag-selection-checkbox") or contains(@class,"checkbox")])[1]`, { note: `Tick ${item}` });
  await app.sleep(1);
}

/** Lines of the open purchase order: item name -> quantity. */
async function orderLines(app: App): Promise<Record<string, number>> {
  const raw = await app.page.evaluate(() => {
    const out: Record<string, string> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window')) return;
      const item = ((r.querySelector('[col-id="itemLinkID"]') as HTMLElement | null)?.innerText || '').trim();
      const idx = r.getAttribute('row-index');
      const q = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="quantity"], [role=row][row-index="${idx}"] [col-id="unitToEnteredValue"]`)]
        .map((c) => ((c as HTMLElement).innerText || '').trim()).find((t) => t);
      if (item) out[item] = q || '';
    });
    return out;
  });
  const lines: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) lines[k] = os.num(v);
  await app.note(`Purchase order lines: ${JSON.stringify(lines)}`);
  return lines;
}

test('Place Order from the Re-order report creates a purchase order for the suggested items',
  { tag: ['@TC_CPUR_192', '@p2', '@reports', '@reorder'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_192', createsData: true });
  const itemA = os.freshName('QA_ItemA_CPUR_192');
  const itemB = os.freshName('QA_ItemB_CPUR_192');
  const supplier = os.freshName('QA_Supplier_CPUR_192');
  const party = os.freshName('QA_Party_CPUR_192');
  const qty: Record<string, number> = {};
  const stockBefore: Record<string, number | null> = {};
  let balBefore = '';
  let before = '';
  let g: rs.Grid = { heads: [], rows: [] };
  const ctx = app.page.context();
  await ctx.route(SHARE, (r) => r.abort());

  try {
    await test.step('Precondition: at least two items suggested by the Re-order report (re-order qty > 0); the supplier exists', async () => {
      await app.useCompany(os.COMPANY);
      for (const [k, it] of [['A', itemA], ['B', itemB]]) {
        await td.ensureItem(app, it);
        await buy(app, supplier, os.freshName('QA192').replace('_', '') + k, it, 10, 50);
      }
      await sell(app, party, true, itemA, 8, 60);
      await sell(app, party, false, itemB, 8, 60);
      for (const it of [itemA, itemB]) stockBefore[it] = await td.itemStock(app, it);
      balBefore = await om.ledgerBalance(app, supplier);
      await reorderPage(app);
      before = await reorderBasedOn(app, 'Sale');
    });

    await test.step("1. Open Report > 'Inventory Report' tab > 'Re-order' and generate it", async () => {
      await reorderPage(app);
      await reorderDays(app, 30);
      g = await generate(app, 'TC_CPUR_192_report');
    });

    await test.step('2. Note the re-order quantity of two suggested items', async () => {
      for (const it of [itemA, itemB]) {
        const row = await itemRow(app, g, it);
        expect(row, `${it} is suggested`).toBeTruthy();
        qty[it] = reorderQty(row!);
        expect(qty[it], `${it} re-order qty > 0`).toBeGreaterThan(0);
      }
      await app.fill('input#SearchBox >> visible=true', '', { optional: true, note: 'Clear the search' });
      await app.sleep(2);
    });

    await test.step('3. Tick those two items', async () => {
      await tick(app, itemA);
      await tick(app, itemB);
    });

    await test.step('4. Leave the multiplier at 1', async () => {
      await app.assertValue('[formcontrolname="ReorderFormulaMultiple"]', '1', { note: 'multiplier 1' });
    });

    let said = '';
    await test.step("5-6. Click 'Place Order'; choose supplier QA_Supplier_Reg if asked; confirm / Save", async () => {
      const toasts = os.watchToasts(app);
      await app.click('xpath=(//button[contains(normalize-space(),"Place Order")])[1]', { note: 'Place Order' });
      await app.sleep(3);
      if (await os.seen(app, 'Select Party') || await os.seen(app, 'Ledger Master')) {
        await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Supplier ${supplier}` });
        await app.sleep(2);
        await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
        await app.press('Enter');
        await app.sleep(3);
      }
      await app.click('xpath=((//ngb-modal-window)[last()]//button[contains(normalize-space(),"Save") or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"])[1]', { optional: true, insideModal: true, note: 'Confirm / Save' });
      await app.sleep(2);
      if (!/success/i.test(await toasts())) await app.press('F10', { optional: true, unlessText: 'Successfully', note: 'F10 Save (the order opened as a form)' });
      for (let t = 0; t < 20 && !/success/i.test(await toasts()); t++) await app.sleep(0.5);
      said = await toasts();
      await app.note(`Place Order: ${said}`);
      expect(said, 'Order is placed (success message)').toMatch(/success/i);
    });

    await test.step('7. Close the WhatsApp / mail share without sending', async () => {
      for (let i = 0; i < 3; i++) {
        const t = (await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '';
        if (!/whats\s*app|mail|share|send/i.test(t)) break;
        await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Close" or normalize-space()="Cancel" or normalize-space()="No" or contains(@class,"close")])[1]', { insideModal: true, note: 'Close the share window (nothing sent)' });
        await app.sleep(1.5);
      }
      await os.home(app);
    });

    await test.step('8. Open Purchase > Order and open the newest order', async () => {
      await pur.purchaseMenu(app, 'Order');
      await app.sleep(2);
      const row = `xpath=(//div[@role="row"][.//div[@col-id][normalize-space()="${supplier}"]])[1]`;
      await app.click(`${row}//div[@col-id][1]`, { note: `The order of ${supplier} (the newest: the supplier is new)` });
      await app.press('Enter', { note: 'Open the order' });
      await app.sleep(5);
      await os.okAlerts(app);
      const lines = await orderLines(app);
      await app.screenshot('TC_CPUR_192_order');
      expect(Object.keys(lines).sort(), 'the order holds only the ticked items (unticked items are not in it)').toEqual([itemA, itemB].sort());
      for (const it of [itemA, itemB]) expect(lines[it], `${it}: its re-order quantity x1`).toBe(qty[it]);
      await app.press('Escape', { note: 'Close the order' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await os.home(app);
    });

    await test.step('Expected: stock and supplier balance do not change', async () => {
      for (const it of [itemA, itemB]) expect(await td.itemStock(app, it), `${it}: stock unchanged by the order`).toBe(stockBefore[it]);
      expect(await om.ledgerBalance(app, supplier), 'supplier balance unchanged by the order').toBe(balBefore);
    });
  } finally {
    await app.cleanup(async () => {
      if (before) {
        await reorderPage(app);
        await reorderBasedOn(app, before);
      }
      await os.home(app);
    });
    await ctx.unroute(SHARE).catch(() => undefined);
  }
});
