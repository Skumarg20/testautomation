// TC_RPT_002: Trial Balance grand totals   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario AR-02. Read-only: the check is that the report balances, so no own data is needed (the figures are compared
// with each other, not with a known value). Data notes: company QA GST Billing General (os.COMPANY; any QA company works).
// The Grand Total is read in the collapsed view (groups only), so the group rows add up to it without counting a ledger
// twice. Expected 2 ("report its amount to QA") is asserted as: the 'Difference in Trial Balance' line, when shown, is
// exactly the gap between the group debits and credits, on the short side; its amount is written to the log.
// QUESTION: that the collapsed view lists only top-level groups (no sub-group twice) is not recorded live.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { dmy, parseDay, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers (no lib helper covers these report screens)
const MODAL = 'ngb-modal-window';
/** Stop the spec's own page reads once an app step has failed (the runner keeps the first failure). */
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** '1,500.000 Cr' -> -1500, '1,500.000 Dr' -> 1500, '' -> 0 */
const signed = (s: string) => os.num(s) * (/cr/i.test(s) ? -1 : 1);
const cents = (n: number) => Math.round(n * 100) / 100;
/** 31-03 of the current financial year (dd-mm-yyyy). */
const fyEnd = () => `31-03-${Number(ors.fyStart().slice(-4)) + 1}`;
/** Is the cell's date the day `d`? ('16-12-2026', '16/12/2026', '2026-12-16', '16-Dec-2026') */
const sameDay = (cell: string, d: Date) => { const p = parseDay(cell.trim().replace(/\//g, '-')); return !!p && dmy(p) === dmy(d); };
/** A date typed / shown as dd-mm-yyyy, in any separator, as a regex source. */
const dateRe = (ddmmyyyy: string) => ddmmyyyy.split('-').join('[-/.]');

type Row = Record<string, string>;
/**
 * Every row of the page's report grids (not of a window), each grid scrolled top to bottom so no row is missed. The pinned
 * name column and the amount columns of one row (same grid, same row-index) are merged; pinned (total) rows are kept
 * apart and come last. Keys are the col-ids; '__text' = all cells joined.
 */
async function gridRows(app: App): Promise<Row[]> {
  halt(app);
  const raw = (await app.page.evaluate(async () => {
    const out: Record<string, Record<string, string>> = {};
    const order: Record<string, number> = {};
    const roots = [...document.querySelectorAll('.ag-root')].filter((r) => !r.closest('ngb-modal-window'));
    const grab = () => roots.forEach((root, gi) => root.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const pin = r.closest('.ag-floating-bottom, .ag-floating-top') ? 1 : 0;
      const idx = Number(r.getAttribute('row-index'));
      const k = `${gi}:${pin}:${idx}`;
      out[k] = out[k] || {};
      order[k] = gi * 1e7 + pin * 1e6 + idx;
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    }));
    grab();
    for (const root of roots) {
      const v = root.querySelector('.ag-body-viewport') as HTMLElement | null;
      if (!v) continue;
      for (let y = 0; y <= v.scrollHeight; y += 250) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
      v.scrollTop = 0;
    }
    return Object.keys(out).filter((k) => Object.keys(out[k]).length).sort((a, b) => order[a] - order[b]).map((k) => out[k]);
  })) as Row[];
  return raw.map((r) => ({ ...r, __text: Object.values(r).join(' | ') }));
}

/** Header texts of the page's grids (not of a window). */
async function headers(app: App): Promise<string[]> {
  halt(app);
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** The row one of whose cells is exactly `name`. */
const byName = (rows: Row[], name: string) => rows.find((r) => Object.entries(r).some(([k, v]) => k !== '__text' && v.trim() === name));

/** The whole text of the page (report heading, date range). */
const pageText = async (app: App) => ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

// ---------------------------------------------------------------- Trial Balance
// Seen live 08-Oct-2026 (backend/knowledge/e2e_specs/accounting-reports.md): /report/trialbalance/tb-group (the report the
// Combined Report > Accounts Report > Trial Balance entry opens), h1 'Trial Balance', '+ Expand All' / '- Collapse All'
// (the state is remembered), columns 'Account Group', '₹ Debit', '₹ Credit' (col-ids Debit / Credit), a 'Grand Total' row.
const EXPAND_BTN = 'xpath=(//button[contains(normalize-space(),"Expand All") or contains(normalize-space(),"Collapse All")])[1]';

async function trialBalance(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
}

const expandLabel = async (app: App) => ((await app.page.locator(EXPAND_BTN).innerText().catch(() => '')) || '').trim();

/** Expanded (ledgers under their groups) or collapsed (groups only). */
async function setExpanded(app: App, on: boolean): Promise<void> {
  const t = await expandLabel(app);
  if (on && /Expand All/i.test(t)) await app.click('xpath=(//button[contains(normalize-space(),"Expand All")])[1]', { note: "'+ Expand All'" });
  if (!on && /Collapse All/i.test(t)) await app.click('xpath=(//button[contains(normalize-space(),"Collapse All")])[1]', { note: "'- Collapse All'" });
  await app.sleep(3);
  halt(app);
  expect(await expandLabel(app), on ? 'the report is expanded (button reads Collapse All)' : 'the report is collapsed (button reads Expand All)')
    .toMatch(on ? /Collapse All/i : /Expand All/i);
}

/** Debit / Credit of the row named `name` (found = false: no such row; amounts 0). */
function tbRow(rows: Row[], name: string): { found: boolean; debit: number; credit: number; debitText: string; creditText: string; net: number } {
  const r = byName(rows, name);
  const debitText = r?.Debit ?? '';
  const creditText = r?.Credit ?? '';
  return { found: !!r, debit: os.num(debitText), credit: os.num(creditText), debitText, creditText, net: cents(os.num(debitText) - os.num(creditText)) };
}

test("Trial Balance grand totals",
  { tag: ['@TC_RPT_002', '@p2', '@reports', '@trial-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_002', createsData: false });
  const toasts = os.watchToasts(app);
  let rows: Row[] = [];
  await app.useCompany(os.COMPANY);

  await test.step("1. Open Report (Combined Report window) > 'Accounts Report' tab > 'Trial Balance'", async () => {
    await trialBalance(app);
  });

  await test.step("2. Wait for the heading 'Trial Balance' and the grid columns 'Account Group', '₹ Debit', '₹ Credit'", async () => {
    const h = await headers(app);
    expect(h.some((x) => /^Account Group$/i.test(x)), "column 'Account Group'").toBe(true);
    expect(h.some((x) => /Debit/i.test(x)), "column '₹ Debit'").toBe(true);
    expect(h.some((x) => /Credit/i.test(x)), "column '₹ Credit'").toBe(true);
  });

  await test.step("3. Do not change the date filter (books from 01-04 of the current year to today)", async () => {
    await app.note('date filter left as it opens');
    await setExpanded(app, false);
  });

  await test.step("4-5. Look at the 'Grand Total' row / Note the '₹ Debit' and '₹ Credit' figures of Grand Total", async () => {
    rows = await gridRows(app);
    await app.screenshot('TC_RPT_002_tb');
    expect(rows.length, 'no blank grid').toBeGreaterThan(1);
    const gt = tbRow(rows, 'Grand Total');
    expect(gt.found, "a 'Grand Total' row").toBe(true);
    await app.note(`Grand Total: Debit ${gt.debitText} Credit ${gt.creditText}`);
    expect(cents(gt.debit), "Grand Total '₹ Debit' = Grand Total '₹ Credit' to the paisa").toBe(cents(gt.credit));
  });

  await test.step("6. Look for a 'Difference in Trial Balance' line and note its amount and side", async () => {
    const gt = tbRow(rows, 'Grand Total');
    const diff = rows.find((r) => /Difference in Trial Balance/i.test(r.__text));
    const groups = rows.filter((r) => r !== diff && !/Grand Total/i.test(r.__text));
    const dr = cents(groups.reduce((s, r) => s + os.num(r.Debit), 0));
    const cr = cents(groups.reduce((s, r) => s + os.num(r.Credit), 0));
    await app.note(`Groups: Debit ${dr} Credit ${cr}; difference line: ${diff ? diff.__text : '(none)'}`);
    if (diff) {
      const dd = os.num(diff.Debit);
      const dc = os.num(diff.Credit);
      await app.note(`REPORT TO QA: Difference in Trial Balance ${dd ? `${dd} Dr` : `${dc} Cr`}`);
      expect(cents(dr + dd), 'groups + difference (Debit) = Grand Total Debit').toBe(cents(gt.debit));
      expect(cents(cr + dc), 'groups + difference (Credit) = Grand Total Credit').toBe(cents(gt.credit));
      expect(cents(dd - dc), 'the difference carries exactly the amount that makes the totals equal').toBe(cents(cr - dr));
    } else {
      expect(dr, 'no difference line: the group debits make the Grand Total').toBe(cents(gt.debit));
      expect(cr, 'no difference line: the group credits make the Grand Total').toBe(cents(gt.credit));
    }
  });

  await test.step("7. Press Esc to close the report", async () => {
    expect(await toasts(), 'no error').not.toMatch(/error|fail|something went wrong/i);
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(2);
  });
  await os.home(app);
});
