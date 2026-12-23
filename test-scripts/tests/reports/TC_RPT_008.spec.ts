// TC_RPT_008: Export Excel/PDF of each report   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario AR-08. Test data the script makes itself: a NEW party QA_TB_RPT_008_<time> (opening 1500 Dr, as TC_RPT_001)
// and NEW ledgers QA_EXP_RPT_008_<time> / QA_INC_RPT_008_<time> with today's journal Dr EXP 250 / Cr INC 250; all
// deleted at the end. Files are read with lib/outstandingReportSteps.exportReport / fileText (icons not seen live).
// The date range expected in a file is the one the report shows on screen (its filter dates, the financial year by default).
// QUESTION: Excel cells hold numbers, so "2 decimals" is checked on the PDF text only; Excel figures are compared by value.
// Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: creates three ledgers and one journal; all deleted at the end.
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

// ---------------------------------------------------------------- Journal (steps of accounting/TC_CACC_142, TC_CACC_214)
const LIST_SEARCH = "input[placeholder^='Search here']:not(#controlRoomSearchField) >> visible=true";

async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function journalLine(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of row ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of row ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
}

/** The Voucher No. in the header of the open voucher ('' when its box is not found). */
// QUESTION: the header box of the Journal 'Voucher No.' is not recorded; [id^="txtVoucherNo"] is from TC_CACC_214.
async function headerVoucherNo(app: App): Promise<string> {
  for (const sel of ['[id^="txtVoucherNo"]', '[formcontrolname="voucherNo"]', '[formcontrolname="entryNo"]']) {
    const box = app.page.locator(`${sel} >> visible=true`).first();
    if (!(await box.count())) continue;
    const v = ((await box.inputValue().catch(() => '')) || (await box.innerText().catch(() => ''))).trim();
    if (v) { await app.note(`Voucher No.: ${v}`); return v; }
  }
  await app.note('Voucher No. box not found in the header');
  return '';
}

/** Accounting Trans. > Journal > Create: today, Dr `exp` / Cr `inc` `amount`, narration, F10. Voucher No. and toasts. */
async function newJournal(app: App, exp: string, inc: string, amount: number, narration: string): Promise<{ vno: string; said: string }> {
  await journalList(app);
  await app.press('F2', { note: 'Create (F2): a new journal voucher' });
  await app.waitText('Journal Voucher');
  await app.sleep(3);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  await journalLine(app, 0, 'Dr', exp, amount);
  await journalLine(app, 1, 'Cr', inc, amount);
  await app.fill('#remark', narration, { note: 'Narration' });
  const vno = await headerVoucherNo(app);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  const said = await toasts();
  await app.note(`Journal save: ${said}`);
  await os.home(app);
  return { vno, said };
}

/** Journal list: search `exp`, double click its row, Delete key, Confirmation Yes. Returns the toasts. */
async function deleteJournal(app: App, exp: string): Promise<string> {
  await journalList(app);
  await app.fill(LIST_SEARCH, exp, { note: `Search ${exp}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[@role="row"][@row-index]//div[@col-id][contains(normalize-space(.),"${exp}")])[1]`, { note: 'Open the voucher' });
  await app.sleep(4);
  const toasts = os.watchToasts(app);
  await app.press('Delete', { note: 'Delete key' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: "Confirmation: 'Yes'" });
  for (let t = 0; t < 16 && !/success/i.test(await toasts()); t++) await app.sleep(0.5);
  const said = await toasts();
  await app.note(`Journal delete: ${said}`);
  await os.home(app);
  return said;
}

/** Precondition of the journal cases: the two own ledgers (opening 0) and today's journal Dr exp / Cr inc 250. */
async function ownJournal(app: App, exp: string, inc: string): Promise<string> {
  expect(await openingCreate(app, { name: exp, group: ['Indirect Exp', 'Indirect Expenses'], amount: 0 }), `${exp} saved`).toMatch(/Record saved successfully/i);
  expect(await openingCreate(app, { name: inc, group: ['Indirect Inc', 'Indirect Incomes'], amount: 0 }), `${inc} saved`).toMatch(/Record saved successfully/i);
  const j = await newJournal(app, exp, inc, 250, `QA journal for ${exp}`);
  expect(j.said, 'the journal is saved').toMatch(/Saved Successfully/i);
  return j.vno;
}

// ---------------------------------------------------------------- Day Book
// Seen live 08-Oct-2026 (accounting-reports.md): /report/daybook/db-default (the Combined Report > Accounts Report >
// Day Book entry), h1 'Day Book', opens on today; col-ids Date, Ledger, VoucherNo, VoucherType, Debit, Credit, User.
async function dayBook(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(5);
}
type DRow = { date: string; ledger: string; vno: string; type: string; debitText: string; creditText: string; debit: number; credit: number };
const drow = (r: Row): DRow => ({ date: r.Date || '', ledger: r.Ledger || '', vno: r.VoucherNo || '', type: r.VoucherType || '',
  debitText: r.Debit || '', creditText: r.Credit || '', debit: os.num(r.Debit), credit: os.num(r.Credit) });
async function dayBookRows(app: App, shot?: string): Promise<DRow[]> {
  const rows = (await gridRows(app)).map(drow).filter((r) => r.ledger || r.vno);
  await app.note(`Day Book: ${rows.length} line(s)`);
  if (shot) await app.screenshot(shot);
  return rows;
}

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

// ---------------------------------------------------------------- downloaded files
/** Every number in a file's text ('1,500.00' -> 1500). */
const fileNums = (t: string) => (t.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

test("Export Excel/PDF of each report",
  { tag: ['@TC_RPT_008', '@p2', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_008', createsData: true });
  const party = os.freshName('QA_TB_RPT_008');
  const exp = os.freshName('QA_EXP_RPT_008');
  const inc = os.freshName('QA_INC_RPT_008');
  let gt = { debit: 0, credit: 0 };
  let range: string[] = [];
  /** the two dates the report shows on screen (dd-mm-yyyy) */
  const screenRange = async () => ((await pageText(app)).match(/\d{2}[-/]\d{2}[-/]\d{4}/g) || []).slice(0, 2).map((d) => d.replace(/\//g, '-'));
  const check = async (kind: 'Excel' | 'PDF', title: RegExp, figures: number[], names: string[]) => {
    const file = await ors.exportReport(app, kind);
    halt(app);
    expect(file, `${kind}: one file is downloaded`).toBeTruthy();
    const text = ors.fileText(file);
    await app.note(`${kind} file ${file}: ${text.slice(0, 400)}`);
    expect(text, `${kind}: the report title`).toMatch(title);
    expect(range.length, 'the date range is shown on screen').toBe(2);
    for (const d of range) expect(text, `${kind}: the date range (${d})`).toMatch(new RegExp(dateRe(d)));
    const nums = fileNums(text);
    for (const f of figures) expect(nums, `${kind}: figure ${f} as on screen`).toContain(f);
    for (const n of names) expect(text, `${kind}: own ledger ${n}`).toContain(n);
    if (kind === 'PDF') for (const f of figures.filter((x) => x > 0)) {
      expect(text.replace(/,/g, ''), `PDF: ${f} with 2 decimals`).toMatch(new RegExp(`(^|[^\\d.])${f.toFixed(2).replace('.', '\\.')}(?![\\d])`));
    }
  };
  try {
    await app.useCompany(os.COMPANY);
    expect(await openingCreate(app, { name: party, amount: 1500, side: 'Dr', onAccount: true }), 'precondition: party saved').toMatch(/Record saved successfully/i);
    await ownJournal(app, exp, inc);

    await test.step("1. Open Report (Combined Report window) > 'Accounts Report' tab > 'Trial Balance'", async () => {
      await trialBalance(app);
    });

    await test.step("2. Wait for the heading 'Trial Balance' and the grid columns 'Account Group', '₹ Debit', '₹ Credit'", async () => {
      const h = await headers(app);
      expect(h.some((x) => /^Account Group$/i.test(x)) && h.some((x) => /Debit/i.test(x)) && h.some((x) => /Credit/i.test(x)),
        "columns 'Account Group', '₹ Debit', '₹ Credit'").toBe(true);
    });

    await test.step("3. Click '+ Expand All'", async () => {
      await setExpanded(app, true);
      const rows = await gridRows(app);
      const g = tbRow(rows, 'Grand Total');
      gt = { debit: g.debit, credit: g.credit };
      expect(tbRow(rows, party).debit, `${party} Debit 1500 on screen`).toBe(1500);
      range = await screenRange();
      await app.note(`screen: Grand Total ${gt.debit} / ${gt.credit}, range ${range.join(' - ')}`);
    });

    await test.step("4-6. Click the Excel export icon; open the downloaded file / Click the PDF export icon; open the downloaded file / Compare the Grand Total and the QA-TB-<ddmm> row with the screen", async () => {
      await check('Excel', /Trial Balance/i, [gt.debit, gt.credit, 1500], [party]);
      await check('PDF', /Trial Balance/i, [gt.debit, gt.credit, 1500], [party]);
    });

    await test.step("7. Repeat for Day Book (today) and Profit & Loss (answer 'No' on Stock Valuation)", async () => {
      await dayBook(app);
      const lines = (await dayBookRows(app)).filter((r) => r.ledger === exp || r.ledger === inc);
      expect(lines.map((r) => r.debit + r.credit), 'Day Book: the two 250.00 lines on screen').toEqual([250, 250]);
      range = await screenRange();
      await check('Excel', /Day Book/i, [250], [exp, inc]);
      await check('PDF', /Day Book/i, [250], [exp, inc]);
      await profitLoss(app);
      await expandAll(app);
      const rows = await gridRows(app);
      expect(sidesOf(rows, exp).map((s) => s.amount), 'P&L: 250.00 expense on screen').toEqual([250]);
      expect(sidesOf(rows, inc).map((s) => s.amount), 'P&L: 250.00 income on screen').toEqual([250]);
      range = await screenRange();
      await check('Excel', /Profit/i, [250], [exp, inc]);
      await check('PDF', /Profit/i, [250], [exp, inc]);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteJournal(app, exp);
      await openingDelete(app, exp);
      await openingDelete(app, inc);
      await openingDelete(app, party);
    });
  }
  await os.home(app);
});
