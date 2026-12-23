// TC_GRBI_090: Purchase batch window 'Show M.R.P./Cost/Rate in place of M.R.P.' (CR 149) changes the sale batch window column   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Test data the script makes itself: a NEW item per run (QA_Item_G90_<time>, created like testData.ensureItem) instead of
// QA_Item_GST12, with stock 5 at M.R.P 120 bought first (Invoice G90<time>) so the sale M.R.P / batch window has a row;
// supplier QA_Supplier_Reg is created when missing; the sale bills use Cash Account (sheet: 'or Cash Account').
// Settings: CR 149 'Show M.R.P./Cost/Rate in place of M.R.P. in Batch Window - Sale' is read from Control Room (its value
// list, step 3) and set to each value in turn; the fixture puts it back after the test (pass or fail).
// QUESTION: the value list of CR 149 is UNVERIFIED (sheet); the sheet's default '1' is taken as the FIRST value of the
// list. Expected 3 ('Record whether the Grocery M.R.P-named batch column changes') is covered by the per-value check below
// (the M.R.P column must show Cost or Rate instead) and the headings are logged.
// Data notes: company QA GST Grocery. No sale bill is saved.
// Destructive: saves one purchase bill and creates an item (both deleted at the end); changes a setting (put back).
// Written 16-Dec-2026 from the sheet steps. 19-Dec-2026 run 1: test timeout after 3.1 h - the laptop was in Modern Standby
// (lid closed, System log Kernel-Power 506/507, 16:00-19:00); CR 149 is now read before any data is made (BLOCKED when
// the Control Room has no such row) and the clean-up is bounded.
import * as cr from '../../lib/controlRoom';
import { test, expect } from '../../lib/fixtures';
import { ControlRoomNotOpen, EnvironmentNotReady } from '../../lib/errors';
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

const CR149 = 'Show M.R.P./Cost/Rate in place of M.R.P. in Batch Window - Sale';

/**
 * CR 149 as the Control Room shows it (label, value, value list); BLOCKED when the screen has no such row.
 * code-kb registry:setting:149: the name comes from a ProfileString comment only - the setting has NO design row
 * (ControlRoomDesignData), its UI candidates are the old ControlRoom/salebill.setting.html and pos.setting.html, and it is
 * not among the scanned rows of backend/config/control_room.json. Read FIRST, before any test data is made.
 */
async function readCr149(app: App): Promise<cr.ReadResult> {
  try {
    return await cr.readSetting(app.page, CR149);
  } catch (e) {
    if (!(e instanceof ControlRoomNotOpen)) throw e;
    throw new EnvironmentNotReady(`BLOCKED: CR 149 '${CR149}' is not on the Control Room screen of QA GST Grocery `
      + `(${(e as Error).message.slice(0, 300)}). The setting has no Control Room design row in the app (code-kb `
      + 'registry:setting:149: name from a ProfileString comment only, no designRows), so it cannot be read or changed from the UI.');
  }
}

/** Runs `fn`, waiting at most `ms`; past that the clean-up is left (noted) so a stuck page cannot hold the run lock for hours. */
async function bounded(app: App, what: string, ms: number, fn: () => Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<'late'>((r) => { timer = setTimeout(() => r('late'), ms); });
  const done = fn().then(() => 'done' as const, (e) => { console.log(`  ${what}: ${String((e as Error)?.message ?? e).slice(0, 200)}`); return 'done' as const; });
  const how = await Promise.race([done, late]);
  if (timer) clearTimeout(timer);
  if (how === 'late') console.log(`  ${what}: still running after ${ms / 1000} s - left (delete the item / bill by hand if they are still there)`);
}
const MRP = /M\.?\s?R\.?\s?P/i;

/** Headings of the open M.R.P lot window ('Closing Qty.'). */
async function lotHeadings(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length && /Closing Qty/.test((m as HTMLElement).innerText));
    const m = ms[ms.length - 1];
    if (!m) return [];
    return [...m.querySelectorAll('.ag-header-cell')].map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
  }).catch(() => []);
}

test("Purchase batch window 'Show M.R.P./Cost/Rate in place of M.R.P.' (CR 149) changes the sale batch window column",
  { tag: ['@TC_GRBI_090', '@p3', '@purchase', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_090', createsData: true });
  const item = os.freshName('QA_Item_G90');
  const inv = invNo('G90');
  let values: string[] = [];
  let now: cr.ReadResult | null = null;
  let made = false;
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany('QA GST Grocery');
      if (app.failed) return;
      now = await readCr149(app);   // BLOCKED here (no data made) when CR 149 is not on the Control Room screen
      await os.home(app);
      made = true;
      await td.ensureItem(app, item);
      await buy(app, inv, item, [{ mrp: 120, qty: 5, rate: 80 }]);
    });

    await test.step("2-3. On the Dashboard click the Settings (gear) icon; in the 'Dashboard Setting' window, on the 'Control Room' card click 'Configure'; Search 'in place of M.R.P' and note the value list", async () => {
      if (app.failed || !now) return;
      const r: cr.ReadResult = now;   // read in step 1, before the test data was made
      values = r.options ?? [];
      await app.note(`CR 149 '${r.label}' = ${r.value}; value list: ${JSON.stringify(values)}`);
      expect(values.length, 'CR 149 has a value list (default and other values)').toBeGreaterThan(1);
      await os.home(app);
    });

    let defaultHeads: string[] = [];
    let mrpAt = -1;
    await test.step('4-7. Open Sale > Bill and press Alt+N; Party Cash Account; Product, Enter; read the column caption and value in the M.R.P / batch window; Esc and exit without saving (CR 149 = the default value)', async () => {
      await app.setSetting(`${CR149} = ${values[0] ?? '1'}`);
      await saleLotWindow(app, item);
      defaultHeads = await lotHeadings(app);
      mrpAt = defaultHeads.findIndex((h) => MRP.test(h));
      await app.note(`CR 149 = ${values[0]}: headings ${defaultHeads.join(' | ')}`);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_090_default');
        expect(mrpAt, 'Default: the column shows M.R.P').toBeGreaterThanOrEqual(0);
        expect((await lotRows(app)).some((r) => /(^|[^\d,])120\.00/.test(r)), 'its value is the M.R.P 120.00').toBe(true);
      }
      await os.home(app);
    });

    await test.step('8. Change CR 149 to the next value, Save, repeat', async () => {
      for (const v of values.slice(1)) {
        await app.setSetting(`${CR149} = ${v}`);
        await saleLotWindow(app, item);
        const heads = await lotHeadings(app);
        await app.note(`CR 149 = ${v}: headings ${heads.join(' | ')}`);
        if (!app.failed) {
          await app.screenshot(`TC_GRBI_090_${v.replace(/\W+/g, '_')}`);
          expect(heads[mrpAt] ?? '', `CR 149 = ${v}: the column shows Cost or Rate instead of M.R.P`).toMatch(/Cost|Rate/i);
          expect(heads[mrpAt] ?? '', `CR 149 = ${v}: the column no longer shows M.R.P`).not.toMatch(MRP);
        }
        await os.home(app);
      }
    });
  } finally {
    // live 19-Dec-2026 run 1: 3 h in this clean-up (the laptop went to standby 16:00-19:00 while a step waited); the
    // clean-up now waits at most 6 minutes so the run lock is never held for hours.
    if (made) await bounded(app, 'clean-up (delete the bill and the item)', 360_000, () => app.cleanup(async () => {
      await os.home(app);
      await dropData(app, [inv], item);
    }));
  }
});
