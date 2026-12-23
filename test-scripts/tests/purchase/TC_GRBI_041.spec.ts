// TC_GRBI_041: Same item bought at a new M.R.P keeps a separate M.R.P stock line   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Rewritten 16-Dec-2026: the old AI script (never run) needed QA_Item_GST12 with stock 10 at M.R.P 95 and never made it,
// and its stock lines mixed with what other runs bought.
// Test data the script makes itself: a NEW item per run (QA_Item_G41_<time>, PCS, created like testData.ensureItem) instead
// of QA_Item_GST12, so its only stock lines are this test's; the precondition purchase 'Qty 10 with M.R.P 95' (Invoice
// G41A<time>, rate 80) and the step-3 bill (Invoice G41B<time> for the sheet's QA-G41); supplier QA_Supplier_Reg is
// created when missing.
// Data notes: company QA GST Grocery (YAML use_company). The sale bill of step 6 is never saved.
// Destructive: saves two purchase bills and creates an item; all are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Used from passed / proven code: purchaseSteps newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill /
// leaveBill / findBill / deleteBill, testData ensureItem / pickOrCreateSupplier / itemStock (purchase specs 11-15 Dec-2026),
// os.home / pickParty / watchToasts (FE_OS_*). The grocery purchase line (Product, M.R.P cell #txt-batchLinkID-<row>,
// Qty, Free, Rate, Disc %, then the 'M.R.P Details' window with #txtratea) and the sale M.R.P lot window ('Closing Qty.')
// are as in purchase/TC_GRBI_030 and sales/TC_GRBI_033 (passed 18/20-Nov-2026).
const SUPPLIER = 'QA_Supplier_Reg';

/** A short Invoice No. no other run uses (the box keeps 16 characters). */
const invNo = (prefix: string) => os.freshName(prefix).replace(/_/g, '').slice(0, 16);

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Grocery purchase line `row`: Product `item`, M.R.P cell `mrp`, Qty, Free 0, Rate, Disc % (`disc`, else Enter);
 *  the 'M.R.P Details' (batch) window that follows is closed keeping its values (left open with `keepOpen`). */
async function grocLine(app: App, row: number, item: string, l: { mrp?: number; qty: number; rate: number; disc?: number }, keepOpen = false): Promise<void> {
  await pur.pickItemAt(app, row, item);
  const mrp = `#txt-batchLinkID-${row}`;
  // live 18-Dec-2026 (run 1): 'Select Item' was still loading (spinner) when the M.R.P cell was checked; wait for it
  await until(app, async () => !(await app.page.locator('ngb-modal-window:visible', { hasText: 'Select Item' }).count()) && (await app.page.locator(mrp).count()) > 0, 30000);
  await app.assertVisible(mrp, { note: 'M.R.P cell' });
  if (l.mrp !== undefined) {
    await app.press('Control+a', { target: mrp });
    for (const ch of String(l.mrp)) await app.press(ch, { target: mrp, note: `M.R.P ${l.mrp}` });
  }
  await app.press('Enter', { target: mrp, note: l.mrp === undefined ? 'M.R.P as offered' : 'M.R.P: Enter' });
  await app.sleep(1.5);
  await pur.cellAt(app, row, 'quantity', l.qty);
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true, note: 'Free 0' });
  await app.sleep(1);
  await pur.cellAt(app, row, 'salePurchaseRate', l.rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  if (l.disc !== undefined) {
    await app.press('Control+a', { target: `#txt-discount1-${row}` });
    await app.fill(`#txt-discount1-${row}`, l.disc, { note: `Disc % ${l.disc}` });
  }
  await app.press('Enter', { target: `#txt-discount1-${row}`, note: 'Disc %: Enter (ends the line)' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  if (keepOpen) return;
  await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the values' });
  for (let i = 0; i < 3; i++) {
    await app.sleep(1);
    await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter' });
  }
  await app.sleep(1.5);
}

/** A saved purchase bill from QA_Supplier_Reg (created when missing), Invoice No. `inv`, with the grocery `lines`. */
async function buy(app: App, inv: string, item: string, lines: { mrp: number; qty: number; rate: number }[]): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  for (const [i, l] of lines.entries()) await grocLine(app, i, item, l);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  await pur.findBill(app, inv);   // asserts the bill is in the Purchase Bill List
  await os.home(app);
}

/** Sale > Bill (Alt+N): party Cash Account when the 'Select Party' window opens, Product `item`: the M.R.P lot window. */
async function saleLotWindow(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(3);
  if (!app.failed && /Select Party/.test(await windows(app))) await os.pickParty(app, 'Cash Account');
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true, note: 'Store: keep the default (when asked)' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
  await app.waitText('Closing Qty');
  await app.sleep(1.5);
}

/** Rows of the open M.R.P lot window: every row's text. */
async function lotRows(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length && /Closing Qty/.test((m as HTMLElement).innerText));
    const m = ms[ms.length - 1];
    if (!m) return [];
    const byRow = new Map<string, string[]>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      byRow.set(k, [...(byRow.get(k) || []), ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()]);
    });
    return [...byRow.values()].map((v) => v.join(' '));
  }).catch(() => []);
}

/** Clean-up: purchase bills `invs` (so the item has no stock), then the item `item` (every step tolerant). */
async function dropData(app: App, invs: string[], item: string): Promise<void> {
  await os.home(app);
  for (const inv of invs) await pur.deleteBill(app, inv);
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true, note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

test('Same item bought at a new M.R.P keeps a separate M.R.P stock line',
  { tag: ['@TC_GRBI_041', '@p1', '@purchase', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_041', createsData: true });
  const item = os.freshName('QA_Item_G41');
  const first = invNo('G41A');
  const inv = invNo('G41B');
  let rows: string[] = [];
  try {
    await test.step('Preconditions: QA GST Grocery; the item has stock 10 at M.R.P 95.00 (a purchase Qty 10 with M.R.P 95 first)', async () => {
      await app.useCompany('QA GST Grocery');
      await td.ensureItem(app, item);
      await buy(app, first, item, [{ mrp: 95, qty: 10, rate: 80 }]);
    });

    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; Pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
    });

    await test.step('3. Invoice No. QA-G41 (here a fresh number), Enter, Enter', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('4. Product QA_Item_GST12 (here the new item); M.R.P: type 100.00; Qty 20; Rate 80; Enter to the end; accept M.R.P Details', async () => {
      await grocLine(app, 0, item, { mrp: 100, qty: 20, rate: 80 });
    });

    await test.step('5. F10 / End to save', async () => {
      await pur.savePurchaseBill(app);
      await pur.leaveBill(app);
      await pur.findBill(app, inv);   // the bill is saved
    });

    await test.step("6. Press Alt+N; Product QA_Item_GST12 (here the new item), Enter: the M.R.P lot window ('Closing Qty.') opens", async () => {
      await saleLotWindow(app, item);
    });

    await test.step('7. Read the M.R.P rows and their Closing Qty', async () => {
      // live 18-Dec-2026 (r2): the lot grid also returns empty filler rows ('   '), which counted as 9 lines - keep only rows
      // that carry a number (the M.R.P lots themselves)
      rows = (await lotRows(app)).filter((r) => /\d/.test(r));
      await app.note(`M.R.P rows: ${rows.join(' || ')}`);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_041');
        expect(rows.length, 'Two M.R.P lines').toBe(2);
        expect(rows.some((r) => /(^|[^\d,])95\.00/.test(r) && /(^|[^\d,])10\.00/.test(r)), 'M.R.P 95.00 with Closing Qty 10 (the old line is not overwritten)').toBe(true);
        expect(rows.some((r) => /(^|[^\d,])100\.00/.test(r) && /(^|[^\d,])20\.00/.test(r)), 'M.R.P 100.00 with Closing Qty 20').toBe(true);
      }
    });

    await test.step('8. Esc; close the sale bill with Esc + Yes', async () => {
      await app.press('Escape', { note: 'Esc: close the M.R.P lot window' });
      await app.sleep(1.5);
      await os.home(app);   // Esc + Yes: the sale bill is left unsaved
    });
    // 9. Optional: open the item's stock report (M.R.P wise) - optional in the sheet, not needed for the expected results
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await dropData(app, [inv, first], item);
    });
  }
});
