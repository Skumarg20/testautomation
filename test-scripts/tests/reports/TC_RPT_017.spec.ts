// TC_RPT_017: Party created with an opening balance in Master > Opening Balance > Ledger, report for the full FY   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario LR-06. Test data the script makes itself: a NEW party QA_LR_RPT_017_<time> (the sheet's QA_LR_<ddmm>_OB),
// Sundry Debtors, Station Others, a fresh mobile, On Account, opening 1500 Dr; deleted at the end.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The list shows 3 decimals
// ("1,500.000 Dr", seen live in opening-balance-entry.md).
// QUESTION: how a non-zero opening is shown in the report (an 'Opening' row or only the Balance) was not seen live; the
// sheet's "first line" is asserted.
// Destructive: creates one ledger with an opening balance; deleted at the end (a refusal leaves it, fresh name each run).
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

// ---------------------------------------------------------------- Master > Opening Balance > Ledger
// Seen live 08-Oct-2026 (backend/knowledge/e2e_specs/opening-balance-entry.md): /partymaster/opening-ledger, heading
// 'Opening Balance', search #SearchBox, columns Ledger Name / Station / ₹ Balance / Action, 'Create/F2' -> 'Create Party'
// (#txtlegername, #drpAccountGroup, #ddlstation, #txtMobile, #ddlBalancingMethod, #txtOpeningBalance, #ddlIsDebitCredit),
// 'F10 Save' -> 'Record saved successfully.', row 'Delete' -> 'Confirmation' Yes. The typeahead pick is the one of
// os.createParty (seen live 11-Dec-2026).
async function openingList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/partymaster/opening-ledger');
  await app.waitText('Opening Balance');
  await app.sleep(3);
}

type OpeningForm = { name: string; group?: [string, string]; amount: number; side?: 'Dr' | 'Cr'; onAccount?: boolean };

/** In the open 'Create Party' form: name, group (typed, label; default Sundry Debtors), station, mobile, method, opening. */
async function openingFill(app: App, o: OpeningForm): Promise<void> {
  const page = app.page;
  await app.fill('#txtlegername', o.name, { note: `Ledger name ${o.name}` });
  if (o.group) {
    await app.click('#drpAccountGroup');
    await app.press('Control+a', { target: '#drpAccountGroup' });
    await app.fill('#drpAccountGroup', o.group[0], { note: `Account Group ${o.group[1]}` });
    await app.sleep(2);
    await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${o.group[1]}"]`, { note: o.group[1] });
    await app.sleep(1.5);
    await app.assertValue('#drpAccountGroup', o.group[1]);
  } else {
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  }
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  // a fresh mobile number each run (the sheet's 9876543210 would be refused as a duplicate on a second run)
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (o.onAccount) await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
  await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', String(o.amount), { note: `Opening Balance ${o.amount}` });
  if (o.side) await app.select('#ddlIsDebitCredit', o.side, { note: `Dr/Cr ${o.side}` });
}

/** 'F10 Save' of the open form; returns the toasts (waits up to 8 s for the first one). */
async function openingSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: "'F10 Save'" });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  const said = await toasts();
  await app.note(`Save: ${said || '(no toast)'}`);
  return said;
}

/** Opening Balance > Ledger > Create/F2 > the form > F10 Save; returns the toasts. */
async function openingCreate(app: App, o: OpeningForm): Promise<string> {
  await openingList(app);
  await app.press('F2', { note: "'Create/F2'" });
  await app.waitText('Create Party');
  await app.sleep(2);
  await openingFill(app, o);
  const said = await openingSave(app);
  await os.home(app);
  return said;
}

/** The '₹ Balance' cell of `name` in the open Opening Balance list (searched first). */
async function openingBalanceOf(app: App, name: string): Promise<string> {
  await app.fill('input#SearchBox >> visible=true', name, { note: `Search ${name}` });
  await app.sleep(3);
  halt(app);
  const v = await app.page.evaluate((n) => {
    const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => /balance/i.test((x as HTMLElement).innerText || ''));
    const id = h?.getAttribute('col-id');
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => !r.closest('.ag-header')
      && [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    const idx = row?.getAttribute('row-index');
    const cell = id && idx !== undefined ? [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined : undefined;
    return cell ? cell.innerText.trim() : '';
  }, name);
  await app.note(`Opening Balance list: ${name} '${v}'`);
  return v;
}

/** Clean-up: Opening Balance > Ledger, the ledger's 'Delete' button, Confirmation Yes (a ledger in use may be refused). */
async function openingDelete(app: App, name: string): Promise<void> {
  await openingList(app);
  await app.fill('input#SearchBox >> visible=true', name, { optional: true, note: `Search ${name}` });
  await app.sleep(3);
  const row = `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { optional: true, note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Griddeletetbtn") or normalize-space()="Delete" or @title="Delete"])[1]`, { optional: true, note: `Delete ${name}` });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
  await os.home(app);
}

test("Party created with an opening balance in Master > Opening Balance > Ledger, report for the full FY",
  { tag: ['@TC_RPT_017', '@p2', '@reports', '@ledger-report'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_017', createsData: true });
  const party = os.freshName('QA_LR_RPT_017');
  try {
    await test.step("1. Log in and open company QA Billing General", async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step("2. Open Master > Opening Balance > Ledger and click Create/F2 (\"Create Party\" opens)", async () => {
      await openingList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
    });

    await test.step("3-4. Type Party Name QA_LR_<ddmm>_OB, Account Group Sundry Debtors, Station Others, Mobile 9876543210, Balancing Method On Account / Type Opening Balance 1500 and choose Dr; press F10 Save", async () => {
      await openingFill(app, { name: party, amount: 1500, side: 'Dr', onAccount: true });
    });

    await test.step("5. Check the toast \"Record saved successfully.\" and the list row \"1,500.000 Dr\"", async () => {
      expect(await openingSave(app), "toast 'Record saved successfully.'").toMatch(/Record saved successfully/i);
      await openingList(app);
      expect(await openingBalanceOf(app, party), "the list row '1,500.000 Dr'").toMatch(/1,500\.000\s*Dr/);
    });

    await test.step("6. Open Report > Combined Report > Accounts Report > Ledger, search QA_LR_<ddmm>_OB, open its report (full FY range by default)", async () => {
      await ledgerReport(app, party);
      expect(await pageText(app), 'full FY range by default').toMatch(new RegExp(`${dateRe(ors.fyStart())}\\s*-?\\s*To\\s*-?\\s*${dateRe(fyEnd())}`, 'i'));
    });

    await test.step("7. Look at the first line / opening figure and the Total row", async () => {
      const r = await readLedger(app, 'TC_RPT_017_ledger');
      expect(r.all.length, 'the report has a first line').toBeGreaterThan(0);
      const first = r.all[0];
      expect(first.text, 'the first line is the opening figure').toMatch(/opening/i);
      expect(first.text, 'opening balance 1500.000 Dr').toMatch(/1,?500\.000?\s*Dr/);
      expect(signed(first.balance || first.text), 'Balance column starts from 1500.000 Dr').toBe(1500);
      expect(r.entries.length, 'no other entry').toBe(0);
      expect(signed(r.total?.balance ?? ''), 'Total / closing balance = 1500.000 Dr').toBe(1500);
      const listed = await ors.ledgerBalance(app, party);
      expect(signed(listed), 'Ledger Master shows 1500 Dr for the party').toBe(1500);
    });
  } finally {
    await app.cleanup(async () => {
      await openingDelete(app, party);
    });
  }
  await os.home(app);
});
