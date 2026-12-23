// TC_RPT_009: P&L net result equals Balance Sheet profit/loss line   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario AR-09. No own data is needed: the two reports are compared with each other for the same period, not with a
// known value. Data notes: company QA GST Billing General (os.COMPANY).
// QUESTION: the names of the net result line on P&L ('Net Profit' / 'Net Loss') and of the 'Profit & Loss' line on the
// Balance Sheet, and the Balance Sheet total row, are not confirmed live (scenario UNVERIFIED).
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

// ---------------------------------------------------------------- Profit & Loss / Balance Sheet (two-sided grids)
// Seen live 08-Oct-2026 (accounting-reports.md): /report/profitloss, first a 'Stock Valuation' window ('Update Balance
// Sheet Stock?' No / Current Date / All Days), h1 'Trading, Profit and Loss Account'; expenses col-id First /
// FirstAmount / FirstTotalAmount (left), incomes Second / SecondAmount / SecondTotalAmount (right). Balance Sheet:
// /report/balancesheet, the same two-sided grid (Liabilities = First, Assets = Second) (reports/TC_CACC_024).
const STOCK_NO = 'xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="No"]';

/** Open P&L and answer the Stock Valuation window 'No'; returns the request URLs sent after the answer. */
async function profitLoss(app: App): Promise<string[]> {
  await os.home(app);
  await app.goto('/report/profitloss');
  await app.waitText('Stock Valuation');
  const urls: string[] = [];
  const on = (r: { url(): string; method(): string }) => { if (r.method() !== 'GET') urls.push(r.url()); };
  app.page.on('request', on);
  await app.click(STOCK_NO, { insideModal: true, note: "Stock Valuation: 'No'" });
  await app.waitText('Trading, Profit and Loss Account');
  await app.sleep(3);
  app.page.off('request', on);
  return urls;
}

/** Expand All (skipped when it already reads Collapse All). */
async function expandAll(app: App): Promise<void> {
  const t = ((await app.page.locator('xpath=(//button[contains(normalize-space(),"Expand All") or contains(normalize-space(),"Collapse All")])[1]').innerText().catch(() => '')) || '').trim();
  if (/Expand All/i.test(t)) await app.click('xpath=(//button[contains(normalize-space(),"Expand All")])[1]', { note: "'+ Expand All'" });
  await app.sleep(3);
}

type Side = { side: 'First' | 'Second'; amount: number; text: string };
/** Every place where a line named `name` stands (left First / right Second) with its amount. */
function sidesOf(rows: Row[], name: string | RegExp): Side[] {
  const hit = (v: string | undefined) => !!v && (typeof name === 'string' ? v.trim() === name : name.test(v));
  const out: Side[] = [];
  for (const r of rows) {
    for (const s of ['First', 'Second'] as const) {
      if (!hit(r[s])) continue;
      const t = r[`${s}Amount`] || r[`${s}TotalAmount`] || '';
      out.push({ side: s, amount: os.num(t), text: r[s] });
    }
  }
  return out;
}

// ---------------------------------------------------------------- Date filter (Alt+D)
/**
 * Alt+D (the 'Date' shortcut): the 'Date Filter' window; From / To typed, OK. Returns the window's text (read before typing).
 * TODO live: the window's boxes (input#fromDateFilter / #toDateFilter and #btn-Ok in Books of Account, TC_PUR_046;
 * lib/outstandingReportSteps.reportDates assumes the first two date boxes) are not recorded on this report.
 */
async function dateFilter(app: App, from: string, to: string): Promise<string> {
  await app.press('Alt+d', { note: 'Alt+D: Date filter' });
  await app.sleep(2);
  halt(app);
  const said = await ors.modalText(app);
  const box = (n: number) => `xpath=((//ngb-modal-window)[last()]//input[@id="fromDateFilter" or @id="toDateFilter" or contains(@class,"mydate") or contains(@id,"Date") or contains(@id,"date")])[${n}]`;
  await app.press('Control+a', { target: box(1) });
  await app.fill(box(1), from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.press('Control+a', { target: box(2) });
  await app.fill(box(2), to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('xpath=((//ngb-modal-window)[last()]//button[@id="btn-Ok" or normalize-space()="OK" or normalize-space()="Ok"])[1]', { insideModal: true, note: 'OK' });
  await app.sleep(4);
  return said;
}

test("P&L net result equals Balance Sheet profit/loss line",
  { tag: ['@TC_RPT_009', '@p2', '@reports', '@balance-sheet'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_009', createsData: false });
  let net: Side | undefined;
  let profit = true;
  let from = '';
  let to = '';
  await app.useCompany(os.COMPANY);

  await test.step("1. Open Report > Accounts Report > Final Account > 'Profit & Loss'; answer 'No' on 'Stock Valuation'", async () => {
    await profitLoss(app);
    await expandAll(app);
  });

  await test.step("2. Read the net profit (or net loss) line at the bottom and its side", async () => {
    const rows = await gridRows(app);
    await app.screenshot('TC_RPT_009_pl');
    const lines = sidesOf(rows, /Net\s*(Profit|Loss)/i);
    await app.note(`P&L net line(s): ${JSON.stringify(lines)}`);
    expect(lines.length, 'P&L shows a net profit / net loss line').toBe(1);
    net = lines[0];
    profit = /profit/i.test(net.text);
  });

  await test.step("3. Note the date range shown", async () => {
    const d = ((await pageText(app)).match(/\d{2}[-/]\d{2}[-/]\d{4}/g) || []).map((x) => x.replace(/\//g, '-'));
    expect(d.length, 'the date range is shown').toBeGreaterThanOrEqual(2);
    [from, to] = d;
    await app.note(`P&L range ${from} - ${to}`);
  });

  await test.step("4. Open Report > Accounts Report > Final Account > 'Balance Sheet' with the same date range (Date filter From / To, OK); answer the Stock Valuation prompt the same way if asked", async () => {
    await os.home(app);
    await app.goto('/report/balancesheet');
    await app.click(STOCK_NO, { insideModal: true, optional: true, timeoutMs: 10000, note: "Stock Valuation (if asked): 'No'" });
    await app.waitText('Balance Sheet');
    await app.sleep(4);
    await dateFilter(app, from, to);
    await app.click(STOCK_NO, { insideModal: true, optional: true, timeoutMs: 8000, note: "Stock Valuation (if asked): 'No'" });
    await app.sleep(2);
  });

  let bs: Side[] = [];
  let rows: Row[] = [];
  await test.step("5. Find the Profit & Loss line (liabilities side for a profit, assets side for a loss)", async () => {
    rows = await gridRows(app);
    await app.screenshot('TC_RPT_009_bs');
    bs = sidesOf(rows, /Profit\s*&\s*Loss/i);
    await app.note(`Balance Sheet P&L line(s): ${JSON.stringify(bs)}`);
    expect(bs.length, "the Balance Sheet has one 'Profit & Loss' line").toBe(1);
  });

  await test.step("6. Compare the two amounts", async () => {
    expect(cents(bs[0].amount), 'same amount as the P&L net result').toBe(cents(net!.amount));
    expect(bs[0].side, profit ? 'a profit stands on the liabilities side' : 'a loss stands on the assets side').toBe(profit ? 'First' : 'Second');
    const total = rows.filter((r) => /^\s*(grand\s*)?total\s*$/i.test(r.First || '') || /^\s*(grand\s*)?total\s*$/i.test(r.Second || '')).pop();
    expect(total, 'the Balance Sheet total row').toBeTruthy();
    const left = os.num(total!.FirstTotalAmount || total!.FirstAmount);
    const right = os.num(total!.SecondTotalAmount || total!.SecondAmount);
    expect(cents(left), 'both sides of the Balance Sheet total the same').toBe(cents(right));
  });
  await os.home(app);
});
