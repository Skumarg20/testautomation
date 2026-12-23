// TC_GRBI_076: Rate-B..Rate-H fields are hidden in the purchase batch window when disabled   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Test data the script makes itself: a NEW item per run (QA_Item_G76_<time>, created like testData.ensureItem) instead of
// QA_Item_GST12; supplier QA_Supplier_Reg is created when missing.
// The purchase batch window is TransactionInBatchComponent, shown in a grocery company as the 'M.R.P Details' window at
// the end of the line (TC_GRBI_030, passed); its rate boxes #txtmrp, #txtratea .. #txtrateh (TC_GRBI_036).
// Settings: Control Room Rate-B .. Rate-H = No (precondition, the default), then Rate-D = Yes (step 6); the fixture puts
// every changed setting back after the test (pass or fail). TODO live: the Control Room labels 'Rate-B' .. 'Rate-H'
// (settings 18, 19, 95-99) are not recorded on screen yet.
// Data notes: company QA GST Grocery (the sheet's alternative QA Billing General: same script, company changed).
// Destructive: no bill is saved (checked in the Purchase Bill List); creates an item (deleted at the end).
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

const RATES_BH = ['B', 'C', 'D', 'E', 'F', 'G', 'H'];

/** Steps 2-3: a new purchase bill of QA_Supplier_Reg with the item; Enter to the batch window ('M.R.P Details'). */
async function batchWindow(app: App, inv: string, item: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
  await pur.billHeader(app, inv);
  await grocLine(app, 0, item, { mrp: 120, qty: 1, rate: 80 }, true);
}

/** Which of M.R.P, Rate A and Rate B .. H boxes are shown in the open batch window. */
async function shownRates(app: App): Promise<Record<string, boolean>> {
  const out: Record<string, boolean> = {};
  if (app.failed) return out;
  const box = (id: string) => app.page.locator(`xpath=(//ngb-modal-window)[last()]//input[@id="${id}"]`).first().isVisible().catch(() => false);
  out.MRP = await box('txtmrp');
  out.A = await box('txtratea');
  for (const r of RATES_BH) out[r] = await box(`txtrate${r.toLowerCase()}`);
  await app.note(`batch window rate boxes shown: ${JSON.stringify(out)}`);
  return out;
}

/** Step 5: Esc and exit without saving; the invoice is not in the Purchase Bill List. */
async function exitUnsaved(app: App, inv: string): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'M.R.P Details', note: 'Esc: close the batch window' });
  await app.sleep(1.5);
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
  await app.sleep(2.5);
  await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
  await os.home(app);
}

test('Rate-B..Rate-H fields are hidden in the purchase batch window when disabled',
  { tag: ['@TC_GRBI_076', '@p2', '@purchase', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_076', createsData: true });
  const item = os.freshName('QA_Item_G76');
  const inv1 = invNo('G76A');
  const inv2 = invNo('G76B');
  try {
    await test.step('1. Log in and open the company (precondition: Control Room > Rate-B..Rate-H = No)', async () => {
      await app.useCompany('QA GST Grocery');
      for (const r of RATES_BH) await app.ensureSetting(`Rate-${r} = No`);
      await td.ensureItem(app, item);
    });

    await test.step('2-3. Open Purchase > Bill (Alt+P), party QA_Supplier_Reg; Product: QA_Item_GST12 (here the new item), Enter to open the batch window', async () => {
      await batchWindow(app, inv1, item);
    });

    await test.step('4. Read the list of sale-rate fields in the batch window', async () => {
      const s = await shownRates(app);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_076_all_no');
        expect(s.MRP, 'M.R.P is shown').toBe(true);
        expect(s.A, 'Rate A (sale rate) is shown').toBe(true);
        for (const r of RATES_BH) expect(s[r], `With all Rate-B..H = No, Rate-${r} is not shown`).toBe(false);
      }
    });

    await test.step('5. Esc and exit without saving', async () => {
      await exitUnsaved(app, inv1);
    });

    await test.step('6. Control Room: set Rate-D = Yes, Save', async () => {
      await app.setSetting('Rate-D = Yes');
      await app.assertSetting('Rate-D = Yes');
    });

    await test.step('7. Repeat the purchase batch window steps', async () => {
      await batchWindow(app, inv2, item);
      const s = await shownRates(app);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_076_rate_d');
        expect(s.D, 'After Rate-D = Yes a Rate-D field appears').toBe(true);
        for (const r of RATES_BH.filter((x) => x !== 'D')) expect(s[r], `Rate-${r} stays hidden`).toBe(false);
      }
      await exitUnsaved(app, inv2);   // Nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await dropData(app, [], item);
    });
  }
});
