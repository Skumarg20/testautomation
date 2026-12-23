// TC_RPT_018: Date filter: set From/To via Date field or Alt+D, click OK   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario LR-07. Test data the script makes itself (the sheet's "QA_Party_Debtor has entries on two dates"): a NEW party
// QA_LR_RPT_018_<time> with a credit sale bill of 100.00 dated in the previous month (today - (day of month + 5)) and one
// of 200.00 today (QA_Item_Exempt x 50); Sale BackDate Billing = Yes for the run (put back by the fixture). Both bills are
// deleted at the end.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General, "any trade works"). The sale bill
// is made with the proven Outstanding steps (lib/outstandingSteps.saleBill, live FE_OS_004): QA_Item_Exempt (0% GST) at its
// rate 50, so its Invoice Value is known (qty x 50) instead of the sheet's QA_Item_GST12; the party is created from the
// bill's Select Party (Create/F2: Sundry Debtors, Station Others, a fresh mobile, opening 0).
// The dated bill must fall in the current financial year: in the first days of April it cannot (the save is refused).
// Destructive: creates a party and two sale bills; the bills are deleted at the end.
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

// ---------------------------------------------------------------- Combined Report > Accounts Report > Ledger
// Seen live 08-Oct-2026 (backend/knowledge/e2e_specs/ledger-report.md): the entry opens the 'Ledger Master' list
// (/partymaster/account-report, the same list as Master > Accounts Master > Ledger); a double click on the name opens
// /report/ledger/ld-standard/..., heading 'Ledger : <name>', whole financial year, col-ids Date, VoucherNo, VoucherType,
// Debit, Credit, ClosingBalance, a pinned Total row (Date = 'Total'), amounts with 3 decimals.
const SEARCH = 'input[placeholder="Search here.."] >> visible=true';

/** Report (left menu) -> 'Combined Report' window -> 'Accounts Report' tab -> `entry`. */
async function combinedReport(app: App, entry: string): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]', { note: 'Click Report in the left menu' });
  await app.waitText('Combined Report');
  await app.sleep(2);
  // TODO live: tab markup of the Combined Report window (TC_PUR_046 / TC_CACC_073 reach its entries by their text)
  await app.click('xpath=(//*[self::a or self::li or self::button or self::span][normalize-space()="Accounts Report"])[last()]', { note: "'Accounts Report' tab" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space()="Accounts Report"]/following::a[normalize-space()="${entry}"])[1]`, { note: `Accounts Report > ${entry}` });
  await app.sleep(3);
}

/** Combined Report > Accounts Report > Ledger: the 'Ledger Master' list. */
async function ledgerMaster(app: App): Promise<void> {
  await combinedReport(app, 'Ledger');
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

async function searchLedger(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

const NAME_CELL = (n: string) => `xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${n}"])[1]`;

/** Double click the ledger name in the open list: the report 'Ledger : <name>' opens. */
async function openLedgerReport(app: App, name: string): Promise<void> {
  await app.dblclick(NAME_CELL(name), { note: `Open the report of ${name}` });
  halt(app);
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
  await app.waitText(name, { note: `the report 'Ledger : ${name}' is open` });
}

/** Combined Report > Accounts Report > Ledger > search > open the ledger's report. */
async function ledgerReport(app: App, name: string): Promise<void> {
  await ledgerMaster(app);
  await searchLedger(app, name);
  await openLedgerReport(app, name);
}

type LRow = { date: string; vno: string; type: string; debit: number; credit: number; balance: string; text: string };
const lrow = (r: Row): LRow => ({ date: r.Date || '', vno: r.VoucherNo || '', type: r.VoucherType || '', debit: os.num(r.Debit),
  credit: os.num(r.Credit), balance: r.ClosingBalance || '', text: r.__text });

/** The open ledger report: voucher rows, opening line(s), the pinned Total row, all rows in order. */
async function readLedger(app: App, shot?: string): Promise<{ entries: LRow[]; opening: LRow[]; total?: LRow; all: LRow[] }> {
  const all = (await gridRows(app)).map(lrow);
  const total = all.find((r) => /^total$/i.test(r.date.trim()));
  const opening = all.filter((r) => r !== total && /opening/i.test(r.text));
  const entries = all.filter((r) => r !== total && !opening.includes(r) && Boolean(r.vno || r.type));
  await app.note(`Ledger report: entries ${JSON.stringify(entries)} opening ${JSON.stringify(opening)} total ${JSON.stringify(total)}`);
  if (shot) await app.screenshot(shot);
  return { entries, opening, total, all: all.filter((r) => r !== total) };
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

test("Date filter: set From/To via Date field or Alt+D, click OK",
  { tag: ['@TC_RPT_018', '@p2', '@reports', '@ledger-report'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_018', createsData: true });
  const party = os.freshName('QA_LR_RPT_018');
  const back = today().getDate() + 5;
  const from = dmy(new Date(today().getFullYear(), today().getMonth(), 1));
  const to = dmy(today());
  const bills: string[] = [];
  let said = '';
  try {
    await test.step("1. Log in and open company QA Billing General", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Sale BackDate Billing = Yes');
      bills.push(await ors.saleBillOn(app, party, 100, back, { create: true }));   // last month
      bills.push(await ors.saleBillOn(app, party, 200, 0));                        // today
      expect(bills.every(Boolean), 'precondition: both bills saved').toBe(true);
    });

    await test.step("2-3. Click Report in the left menu; the \"Combined Report\" window opens / Click the \"Accounts Report\" tab and click \"Ledger\"; the \"Ledger Master\" list opens", async () => {
      await ledgerMaster(app);
    });

    await test.step("4. Type QA_Party_Debtor in the Search box of \"Ledger Master\"", async () => {
      await searchLedger(app, party);
    });

    await test.step("5. Double click the ledger name QA_Party_Debtor (or highlight it and press Enter); the report \"Ledger : QA_Party_Debtor\" opens", async () => {
      await openLedgerReport(app, party);
      expect((await readLedger(app)).entries.map((e) => e.vno).sort(), 'before the filter both bills are listed').toEqual([...bills].sort());
    });

    await test.step("6-8. Click the Date field at the top (or press Alt+D); the \"Date Filter\" window opens / Set From = first day of the current month, To = today / Click OK", async () => {
      said = await dateFilter(app, from, to);
      expect(said, "the 'Date Filter' window opens on Alt+D").toMatch(/Date\s*Filter/i);
    });

    await test.step("9. Read the date range shown in the header and the Date column of every row", async () => {
      expect(await pageText(app), 'after OK the header shows the new range').toMatch(new RegExp(`${dateRe(from)}\\s*-?\\s*To\\s*-?\\s*${dateRe(to)}`, 'i'));
      const r = await readLedger(app, 'TC_RPT_018_ledger');
      for (const e of r.entries) {
        const d = parseDay(e.date.replace(/\//g, '-'));
        expect(!!d && d >= parseDay(from)! && d <= parseDay(to)!, `row ${e.vno} dated ${e.date} is inside ${from}..${to}`).toBe(true);
      }
      expect(r.entries.map((e) => e.vno), 'the bill of last month is not listed').not.toContain(bills[0]);
      expect(r.entries.map((e) => e.vno), "today's bill is listed").toContain(bills[1]);
      expect(cents(r.total?.debit ?? -1), 'Total row recalculated for the range').toBe(cents(r.entries.reduce((s, e) => s + e.debit, 0)));
      expect(r.total?.debit, "Total row Debit = today's bill only").toBe(200);
    });
  } finally {
    await app.cleanup(async () => {
      for (const b of bills.filter(Boolean)) await os.deleteBill(app, b);
    });
  }
  await os.home(app);
});
