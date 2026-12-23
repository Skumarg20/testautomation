// TC_CACC_019: Books of Account Refresh (3 lines menu) shows a voucher saved after the book was opened   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:296781 (refresh by clicking the 3 horizontal lines).
// Test data the script makes itself: a NEW On Account debtor (QA_Party_CACC_019_<time>, in place of the shared
// QA_Party_Debtor; On Account so the receipt has no Bill Adjustment window) and, while the book is open, a cash receipt of
// 123 from it saved in a second browser tab of the same signed-in session.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General, any trade works). The second tab
// is a new page of the same browser context driven by its own App (lib/app.ts), with rs.receiptNoAdjust.
// QUESTION: MargBooks keeps one tab per login ('app-tab-lock', lib/fixtures.ts); whether the first tab still works after a
// second one opened is not known live. The sheet asks for a second tab, so the case does that.
// TODO live: the Combined Report section 'Books of Account', the Date window, the 3-horizontal-lines menu and its Refresh.
// Destructive: creates one ledger and one receipt in the QA company (kept: the receipt is the book's own row).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { App } from '../../lib/app';
import { installEvalCompat } from '../../lib/evalCompat';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers
/** Report (left menu): the 'Combined Report' window, tabs Accounts Report / Inventory Report / Statutory Report (as the
 *  passing gst/TC_CACC_060: openScreen('report'), then the tab and the entry by their text). */
async function combinedReport(app: App, tab?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('report', { note: "Report in the left menu: the 'Combined Report' window" });
  await app.waitText('Accounts Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `Tab '${tab}'` });
    await app.sleep(2);
  }
}

/** Click the entry `name` of the open Combined Report; with `section`, the first one after that heading (the same
 *  words are also in the side menu). TODO live: the section headings are taken from the sheet / careportal. */
async function reportEntry(app: App, name: string, section?: string): Promise<void> {
  const own = `not(ancestor::nav) and not(ancestor::*[contains(@class,"sidebar") or contains(@class,"side-menu")])`;
  const xp = section
    ? `xpath=//*[normalize-space(text())="${section}"]/following::*[normalize-space(text())="${name}"][${own}]`
    : `xpath=//*[normalize-space(text())="${name}"][${own}]`;
  await app.click(xp, { note: section ? `${section} > ${name}` : name });
  await app.sleep(4);
}

/** The text of the page outside the windows (titles, captions), spaces collapsed. */
async function pageText(app: App): Promise<string> {
  return ((await app.page.evaluate(() => {
    const c = document.body.cloneNode(true) as HTMLElement;
    c.querySelectorAll('ngb-modal-window, nav, .sidebar').forEach((e) => e.remove());
    return c.innerText || c.textContent || '';
  }).catch(() => '')) as string).replace(/\s+/g, ' ');
}
type Row = Record<string, string>;

/**
 * Every row of the report grid (on the page, or in the top window), scrolled down and to the right so every row and
 * column is drawn (the grids draw only what is in view). Each row is keyed by its header text (as shown), by
 * 'col:<col-id>', and '_text' holds the whole row. Rows of a second grid (e.g. the Grand Total grid) come after.
 */
async function readAll(app: App, where: 'page' | 'modal' = 'page'): Promise<{ heads: string[]; rows: Row[] }> {
  const out = (await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const mine = (e: Element) => inModal || !e.closest('ngb-modal-window');
    const roots = [...root.querySelectorAll('.ag-root')];
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!mine(h)) return;
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) heads[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (!mine(r) || r.closest('.ag-header')) return;
        const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : ''}${r.getAttribute('row-index')}`;
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const t = ((c as HTMLElement).innerText || '').trim();
          if (t) rows[k][c.getAttribute('col-id')!] = t;
        });
      });
    };
    grab();
    const vs = ([...root.querySelectorAll('.ag-body-viewport')] as HTMLElement[]).filter(mine);
    const hs = ([...root.querySelectorAll('.ag-center-cols-viewport, .ag-header-viewport, .ag-body-horizontal-scroll-viewport')] as HTMLElement[]).filter(mine);
    for (const v of vs.slice(0, 2)) {
      for (let y = 0; y <= v.scrollHeight + 300; y += 300) {
        v.scrollTop = y;
        const wide = Math.max(v.scrollWidth, ...hs.map((h) => h.scrollWidth));
        for (let x = 0; x <= wide + 500; x += 500) {
          v.scrollLeft = x;
          hs.forEach((h) => { h.scrollLeft = x; });
          await new Promise((r) => setTimeout(r, 200));
          grab();
        }
        v.scrollLeft = 0;
        hs.forEach((h) => { h.scrollLeft = 0; });
      }
      v.scrollTop = 0;
    }
    const order = (k: string) => { const [a, b] = k.split(':'); return Number(a) * 1e6 + (b.startsWith('f') ? 5e5 : 0) + Number(b.replace('f', '')); };
    return { heads, rows: Object.keys(rows).sort((a, b) => order(a) - order(b)).map((k) => rows[k]) };
  }, where === 'modal')) as { heads: Record<string, string>; rows: Record<string, string>[] };
  const rows = out.rows.filter((r) => Object.keys(r).length).map((r) => {
    const o: Row = { _text: Object.values(r).join(' | ') };
    for (const [id, v] of Object.entries(r)) {
      o[`col:${id}`] = v;
      if (out.heads[id]) o[out.heads[id]] = v;
    }
    return o;
  });
  return { heads: Object.values(out.heads), rows };
}

/** The value of the first column whose header matches `head` ('' when the row has none). */
const cell = (r: Row | undefined, head: RegExp): string => {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && h !== '_text' && head.test(h));
  return k ? r[k] : '';
};

/** '1,500.00 Cr' -> -1500, '1,500.00 Dr' / '1500' -> 1500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Is a column with this caption shown ('₹ Debit' counts as Debit, 'Voucher No.' as Voucher No)? */
const normHead = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasColumn = (heads: string[], name: string) => heads.some((h) => normHead(h) === normHead(name));

/** Does the text show the amount `n` (any thousands separators, 2 decimals or none)? */
const hasAmount = (text: string, n: number) => (text.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).some((x) => Math.abs(parseFloat(x) - Math.abs(n)) < 0.005);

/** Is `n` the row's Debit or Credit amount? */
const inDrCr = (r: Row | undefined, n: number) => [/debit/i, /credit/i].some((h) => Math.abs(os.num(cell(r, h)) - n) < 0.005);
// ---------------------------------------------------------------- end of local helpers

test('Books of Account Refresh (3 lines menu) shows a voucher saved after the book was opened',
  { tag: ['@TC_CACC_019', '@p3', '@reports', '@books-of-account'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_019', createsData: true });
  const party = os.freshName('QA_Party_CACC_019');
  const AMOUNT = 123;
  let bookUrl = '';
  let before = 0;
  const own = async () => (await readAll(app)).rows.filter((r) => r._text.includes(party) && inDrCr(r, AMOUNT));

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await rs.newLedger(app, party, { onAccount: true });
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3. Go to the 'Books of Account' section / tab", async () => {
    await app.assertText('Books of Account');
  });

  await test.step("4. Click 'Receipt' and set the date to today", async () => {
    await reportEntry(app, 'Receipt', 'Books of Account');
    await app.waitText('Books of Account');
    await rs.reportDates(app, os.todayDash(), os.todayDash());
    bookUrl = app.page.url();
  });

  await test.step('5. Note the row count', async () => {
    const g = await readAll(app);
    before = g.rows.filter((r) => cell(r, /^date$/i)).length;
    await app.note(`Receipt Book rows before: ${before}`);
    await app.screenshot('TC_CACC_019_before');
    expect((await own()).length, `before Refresh the ${AMOUNT} receipt is not shown`).toBe(0);
  });

  await test.step('6. In a second browser tab open Accounting Trans. > Receipt, create an own receipt from QA_Party_Debtor of 123, save with F10 / End', async () => {
    const page2 = await app.page.context().newPage();
    await installEvalCompat(page2);
    const app2 = new App(page2, test.info());
    try {
      await app2.goto('/dashboard');
      await app2.waitText('Net Sale');
      expect(await rs.receiptNoAdjust(app2, party, AMOUNT), 'the On Account receipt opens no Bill Adjustment window').toBe(false);
      if (app2.pendingFailure) throw app2.pendingFailure;
    } finally {
      await page2.close().catch(() => undefined);
    }
  });

  await test.step('7. Go back to the Receipt Book tab (do not reopen the report)', async () => {
    await app.page.bringToFront();
    await app.sleep(2);
    expect(app.page.url(), 'still the same Receipt Book page').toBe(bookUrl);
    expect((await own()).length, `before Refresh the ${AMOUNT} receipt is not shown`).toBe(0);
  });

  await test.step('8. Click the 3-horizontal-lines menu and choose Refresh', async () => {
    await app.click('xpath=//*[(contains(@class,"fa-bars") or contains(@class,"hamburger") or contains(@class,"menu-icon") or @title="Menu") and not(ancestor::nav) and not(ancestor::ngb-modal-window)]', { note: '3-horizontal-lines menu' });
    await app.sleep(1);
    await app.click('xpath=//*[(self::a or self::button or self::li or self::span) and normalize-space(.)="Refresh"]', { note: 'Refresh' });
    await app.sleep(5);
    await app.screenshot('TC_CACC_019_after');
    expect(app.page.url(), 'the report was not reopened (same page)').toBe(bookUrl);
    const rows = await own();
    expect(rows.length, `after Refresh the ${AMOUNT} receipt of ${party} is listed`).toBe(1);
    expect(cell(rows[0], /^date$/i), 'dated today').toBe(os.todayDash());
  });

  await os.home(app);
});
