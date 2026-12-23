// TC_RPT_028: Export ledger report as Excel   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario LR-17.
// Test data the script makes itself: a NEW party (the sheet's QA_Party_Debtor), one credit sale bill today of
// 6 x 50 = 300.00 (QA_Item_Exempt, 0% GST) and one Cash receipt of 100.00 today adjusted against it, so the closing
// balance is 200.00 Dr. Receipt and bill are deleted at the end.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General, "any trade works"). The sale bill
// is made with the proven Outstanding steps (lib/outstandingSteps.saleBill, live FE_OS_004): QA_Item_Exempt (0% GST) at its
// rate 50, so its Invoice Value is known (qty x 50) instead of the sheet's QA_Item_GST12; the party is created from the
// bill's Select Party (Create/F2: Sundry Debtors, Station Others, a fresh mobile, opening 0).
// The file is saved with lib/outstandingReportSteps.exportReport('Excel') (toolbar 'Excel', seen live in
// ledger-report.md; the icon's title is not recorded) and read with fileText (openpyxl). Dates may be stored as Excel
// dates, so a row's date is found as dd-mm-yyyy or yyyy-mm-dd.
// Destructive: creates a party, a sale bill and a receipt; the receipt and the bill are deleted at the end.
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

// ---------------------------------------------------------------- downloaded files
/** Every number in a file's text ('1,500.00' -> 1500). */
const fileNums = (t: string) => (t.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

test("Export ledger report as Excel",
  { tag: ['@TC_RPT_028', '@p2', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_028', createsData: true });
  const party = os.freshName('QA_LR_RPT_028');
  let bill = '';
  let paid = false;
  let screen: Awaited<ReturnType<typeof readLedger>>;
  let text = '';
  try {
    await test.step("1. Log in and open company QA Billing General", async () => {
      await app.useCompany(os.COMPANY);
      bill = await os.saleBill(app, party, 300, { create: true });
      expect(bill, 'precondition: the bill is saved').toBeTruthy();
      await os.receipt(app, party, 100, [bill]);
      paid = true;
    });

    await test.step("2-3. Click Report in the left menu; the \"Combined Report\" window opens / Click the \"Accounts Report\" tab and click \"Ledger\"; the \"Ledger Master\" list opens", async () => {
      await ledgerMaster(app);
    });

    await test.step("4. Type QA_Party_Debtor in the Search box of \"Ledger Master\"", async () => {
      await searchLedger(app, party);
    });

    await test.step("5. Double click the ledger name QA_Party_Debtor (or highlight it and press Enter); the report \"Ledger : QA_Party_Debtor\" opens", async () => {
      await openLedgerReport(app, party);
    });

    await test.step("6. Note the row count and the closing balance (Total row)", async () => {
      screen = await readLedger(app, 'TC_RPT_028_screen');
      expect(screen.entries.length, 'rows on screen: the sale and the receipt').toBe(2);
      expect(signed(screen.total?.balance ?? ''), 'closing balance on screen 200.000 Dr').toBe(200);
    });

    await test.step("7-8. Click Excel in the toolbar / Open the downloaded file", async () => {
      const file = await ors.exportReport(app, 'Excel');
      halt(app);
      expect(file, 'an Excel file is downloaded').toMatch(/\.xlsx?$/i);
      text = ors.fileText(file);
      await app.note(`Excel: ${text.slice(0, 600)}`);
    });

    await test.step("9. Compare its rows and closing balance with the screen", async () => {
      expect(text, `the file is for ${party}`).toContain(party);
      const nums = fileNums(text);
      for (const e of screen.entries) {
        expect(text, `row ${e.vno}: voucher no.`).toContain(e.vno);
        const d = parseDay(e.date.replace(/\//g, '-'));
        expect(!!d && (new RegExp(dateRe(dmy(d))).test(text) || text.includes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)), `row ${e.vno}: date ${e.date}`).toBe(true);
        if (e.debit) expect(nums, `row ${e.vno}: debit ${e.debit}`).toContain(e.debit);
        if (e.credit) expect(nums, `row ${e.vno}: credit ${e.credit}`).toContain(e.credit);
      }
      expect(nums, 'the same closing balance (200)').toContain(os.num(screen.total?.balance));
    });
  } finally {
    await app.cleanup(async () => {
      if (paid) await os.deleteReceipt(app, party);
      if (bill) await os.deleteBill(app, bill);
    });
  }
  await os.home(app);
});
