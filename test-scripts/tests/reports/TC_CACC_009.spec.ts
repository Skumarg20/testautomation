// TC_CACC_009: Day Book for a previous financial year range does not show current-year bills (MB-034182)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_009_<time>) and one credit sale bill of
// ₹1,000 dated today (QA_Item_Exempt 20 x 50, os.saleBill): a known current-year bill that must not show in the
// previous-FY range and must show in the current-FY range.
// Data notes: company QA GST Billing General (os.COMPANY). The sheet needs a company with two financial years and bills
// in both; the previous-FY bills cannot be made by a script (the FY is closed) - QUESTION: does QA GST Billing General
// have a previous FY with bills? If not, the previous-FY count is 0 on both sides. "Another tab" is not used (MargBooks
// allows one tab): the Sale > Bill list is opened after the Day Book in the same tab, with the list's period filter
// (#txtfromDate / #txttoDate / #txtApply as lib/app.ts widenListPeriod). Sale rows are counted by voucher number.
// Destructive: creates a party and a sale bill (the bill is deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { xq } from '../../lib/userPowerSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers (chunk reports_02, written 16-Dec-2026, NOT run)
// Selectors and where they come from:
//  - Report menu link a.menulink[title="Reports"], a tab and a report clicked by their text, and the 'Date Filter' window
//    (input#fromDateFilter / input#toDateFilter / #btn-Ok): tests/accounting/TC_COTH_173 (tagged passed).
//  - Ledger Master list (Alt+L, 'Search here..' box, col-ids LedgerName / "0" = closing balance): reports/TC_CACC_012,
//    TC_RPT_035 (passed) and lib/outstandingMoreSteps.ledgerBalance.
//  - Ledger report: route /report/ledger/ld-standard, heading 'Ledger : <name>', col-ids Date / VoucherNo / VoucherType /
//    Debit / Credit / ClosingBalance, pinned Total row (Date = 'Total'), 3-decimal amounts; Day Book: /report/daybook/
//    db-default, col-ids Date / Ledger / VoucherType / VoucherNo / Debit / Credit / User; Trial Balance '+ Expand All',
//    col-ids Debit / Credit: backend/knowledge/e2e_specs/ledger-report.md + accounting-reports.md (seen live 08-Oct-2026).
//  - Ledger create (Alt+L > F2 'Create Party', #txtlegername, #drpAccountGroup, #ddlstation, #txtMobile, Account No for a
//    bank) and Payment / Receipt vouchers (list, Create/F2, Mode Enter = Cash Account, #txt-ledgerLinkID-0,
//    #txt-drAmount-0, #txt-crAmount-0, Del Delete + Yes): tests/accounting/TC_ACC_002 / TC_ACC_046 (built on
//    lib/outstandingSteps.receiptTo, seen live 11-Dec-2026); bank mode (Payment Mode box drpPaymentModeAutocomplete<n>,
//    col-ids instype / insno, #txt-insno-0, 'Do you want to create cheque book ?' No): e2e_specs/bank-entry-reconciliation.md.
//  - List period filter (period button, #txtfromDate / #txttoDate / #txtApply): lib/app.ts widenListPeriod.
// Every place not seen live says "TODO live:".
const SEARCH = 'input[placeholder="Search here.."] >> visible=true';
const ROW_CELL = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;
const LIST_ROW = (ledger: string) => `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)=${xq(ledger)}]]`;
const LM_ROW = (name: string) => `xpath=(//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()=${xq(name)}]])[1]`;

/** '500.000 Cr' -> -500, '500.000 Dr' -> 500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);
const r2 = (n: number): number => Math.round(n * 100) / 100;
/** dd-mm-yyyy -> Date (local midnight) */
const parseDmy = (s: string): Date => { const [d, m, y] = s.split('-').map(Number); return new Date(y, m - 1, d); };
/** The first dd-mm-yyyy (or dd/mm/yyyy) date in a text, as dd-mm-yyyy ('' when none). */
const dateIn = (s: string): string => { const m = String(s || '').match(/(\d{2})[-/](\d{2})[-/](\d{4})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
const fyStart = (): Date => { const d = today(); return new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1); };

/** Report (left menu) -> 'Combined Report' window -> tab (when given) -> the report `entry`, clicked by its text. */
async function combinedReport(app: App, entry: string, tab: string | null = 'Accounts Report'): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (left menu)' });
  await app.waitText('Combined Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `'${tab}' tab` });
    await app.sleep(1.5);
  }
  // TODO live: the report links of the Combined Report window are clicked by their exact text
  await app.clickText(entry, { note: `'${entry}'` });
  await app.sleep(3);
}

/** The 'Ledger Master' list: by Report > Combined Report > Accounts Report > Ledger, or by Master > Ledger (Alt+L). */
async function ledgerMaster(app: App, via: 'report' | 'master' = 'report'): Promise<void> {
  if (via === 'report') await combinedReport(app, 'Ledger');
  else {
    await os.home(app);
    await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  }
  await app.waitText('Ledger Master');
  await app.sleep(2);
}

/** Type in the 'Search here..' box of the open list. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** Names (LedgerName cells) of the rows of the open ledger list. */
async function listedLedgers(app: App): Promise<string[]> {
  return app.page.evaluate(async () => {
    const seen: string[] = [];
    const grab = () => document.querySelectorAll('div.ag-row [col-id="LedgerName"]').forEach((c) => {
      const t = ((c as HTMLElement).innerText || '').trim();
      if (t && !c.closest('ngb-modal-window') && !seen.includes(t)) seen.push(t);
    });
    grab();
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 200)); grab(); }
    if (v) v.scrollTop = 0;
    return seen;
  });
}

/** Ledger Master list -> search -> double click the name: the report 'Ledger : <name>' is open. */
async function openLedgerReport(app: App, name: string, via: 'report' | 'master' = 'report'): Promise<void> {
  await ledgerMaster(app, via);
  await searchList(app, name);
  await app.dblclick(`${LM_ROW(name)}//div[@col-id="LedgerName"]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
}

type LRow = { Date: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number; Balance: string; raw: Record<string, string> };
type Ledger = { heading: string; period: string; rows: LRow[]; total?: LRow; closing: string };

/** Every row of the open ledger report (grid scrolled so every row is drawn), its Total row and the closing balance. */
async function readLedger(app: App): Promise<Ledger> {
  const out = (await app.page.evaluate(async () => {
    const seen: Record<string, Record<string, string>> = {};
    const roots = [...document.querySelectorAll('.ag-root')];
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window')) return;
      const k = roots.indexOf(r.closest('.ag-root') as Element) + (r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : 'b') + r.getAttribute('row-index');
      seen[k] = seen[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t) seen[k][c.getAttribute('col-id')!] = t; });
    });
    grab();
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
    const body = document.body.innerText || '';
    const h = body.split('\n').map((x) => x.trim()).find((x) => /^Ledger\s*:/i.test(x)) || '';
    const p = body.match(/\d{2}-\d{2}-\d{4}\s*-?\s*To\s*-?\s*\d{2}-\d{2}-\d{4}/i);
    return { rows: Object.values(seen), heading: h, period: p ? p[0] : '' };
  })) as { rows: Record<string, string>[]; heading: string; period: string };
  const all: LRow[] = out.rows.filter((r) => Object.keys(r).length).map((r) => ({ Date: r.Date || '', VoucherNo: r.VoucherNo || '',
    VoucherType: r.VoucherType || '', Debit: os.num(r.Debit), Credit: os.num(r.Credit), Balance: r.ClosingBalance || '', raw: r }));
  const total = all.find((r) => /^total$/i.test(r.Date.trim()));
  const rows = all.filter((r) => !/^total$/i.test(r.Date.trim()) && (r.VoucherNo || r.VoucherType || r.Debit || r.Credit));
  const closing = total?.Balance || (rows.length ? rows[rows.length - 1].Balance : '');
  await app.note(`Ledger report '${out.heading}' (${out.period}): ${JSON.stringify(rows.map(({ raw, ...x }) => x))} total ${JSON.stringify(total ? { ...total, raw: undefined } : null)} closing '${closing}'`);
  return { heading: out.heading, period: out.period, rows, total, closing };
}

/** Open the ledger report of `name`, read it, go back to the dashboard. */
async function ledgerReport(app: App, name: string, via: 'report' | 'master' = 'report'): Promise<Ledger> {
  await openLedgerReport(app, name, via);
  const r = await readLedger(app);
  await os.home(app);
  return r;
}

/** Report > Combined Report > Accounts Report > Day Book (opens on today). */
async function openDayBook(app: App): Promise<void> {
  await combinedReport(app, 'Day Book');
  await app.page.waitForURL(/report\/daybook/i, { timeout: 30000 });
  await app.waitText('Day Book');
  await app.sleep(4);
}

type DRow = { Date: string; Ledger: string; VoucherType: string; VoucherNo: string; Debit: number; Credit: number; User: string; raw: Record<string, string> };
type DayBook = { heads: string[]; colIds: string[]; rows: DRow[]; total?: DRow; period: string };

/** The open Day Book: header texts and col-ids (left to right), every line, the Grand Total row and the period shown. */
async function readDayBook(app: App): Promise<DayBook> {
  const out = (await app.page.evaluate(async () => {
    const seen: Record<string, Record<string, string>> = {};
    const roots = [...document.querySelectorAll('.ag-root')];
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window')) return;
      const k = roots.indexOf(r.closest('.ag-root') as Element) + (r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : 'b') + r.getAttribute('row-index');
      seen[k] = seen[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t) seen[k][c.getAttribute('col-id')!] = t; });
    });
    grab();
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
    if (v) v.scrollTop = 0;
    const hs = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).filter((h) => !h.closest('ngb-modal-window'))
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const ids: string[] = []; const heads: string[] = [];
    hs.forEach((h) => { const id = h.getAttribute('col-id')!; if (!ids.includes(id)) { ids.push(id); heads.push((h.innerText || '').replace(/\s+/g, ' ').trim()); } });
    const p = (document.body.innerText || '').match(/\d{2}-\d{2}-\d{4}\s*-?\s*To\s*-?\s*\d{2}-\d{2}-\d{4}/i);
    return { rows: Object.values(seen), heads, ids, period: p ? p[0] : '' };
  })) as { rows: Record<string, string>[]; heads: string[]; ids: string[]; period: string };
  const all: DRow[] = out.rows.filter((r) => Object.keys(r).length).map((r) => ({ Date: r.Date || '', Ledger: r.Ledger || '',
    VoucherType: r.VoucherType || '', VoucherNo: r.VoucherNo || '', Debit: os.num(r.Debit), Credit: os.num(r.Credit), User: r.User || '', raw: r }));
  const isTotal = (r: DRow) => /grand\s*total/i.test(Object.values(r.raw).join(' '));
  const total = all.find(isTotal);
  const rows = all.filter((r) => !isTotal(r) && (r.Ledger || r.VoucherNo || r.Debit || r.Credit));
  await app.note(`Day Book (${out.period}) heads ${JSON.stringify(out.heads)} ids ${JSON.stringify(out.ids)}: ${rows.length} lines, total ${JSON.stringify(total ? { Debit: total.Debit, Credit: total.Credit } : null)}`);
  return { heads: out.heads, colIds: out.ids, rows, total, period: out.period };
}

/** `key` (D in the Day Book, Alt+D in other reports) -> 'Date Filter' window -> From / To -> Ok. */
async function dateFilter(app: App, key: string, from: string, to: string): Promise<void> {
  await app.press(key, { note: `${key}: Date Filter` });
  await app.waitText('Date Filter');
  await app.sleep(1);
  await app.press('Control+a', { target: 'input#fromDateFilter' });
  await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.press('Control+a', { target: 'input#toDateFilter' });
  await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
  await app.sleep(4);
}

/** Text of every visible window (newest first). */
async function windowsText(app: App): Promise<string> {
  return (await om.windowsText(app)).replace(/\s+/g, ' ');
}

// ---------------------------------------------------------------- configuration windows (C / Configuration)

/** The control of a setting row in the last open window, found by its label text. TODO live: markup of the rows. */
const CFG = (label: string) => `xpath=((//ngb-modal-window)[last()]//*[contains(normalize-space(text()),${xq(label)})]/following::*[self::select or self::input][1])[1]`;

/** Shown value of a setting in the open configuration window (select: chosen text; checkbox: Yes/No; box: value). */
async function cfgRead(app: App, label: string): Promise<string> {
  const loc = app.page.locator(CFG(label));
  const v = await loc.evaluate((e) => {
    if (e.tagName === 'SELECT') { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex] || { text: '' }).text.trim(); }
    const i = e as HTMLInputElement;
    if (i.type === 'checkbox' || i.type === 'radio') return i.checked ? 'Yes' : 'No';
    return (i.value || '').trim();
  }, undefined, { timeout: 10000 });
  await app.note(`Configuration '${label}' = '${v}'`);
  return v;
}

/** Set a setting of the open configuration window to the option whose text matches `want` (Yes / No / Debit ...). */
async function cfgSet(app: App, label: string, want: RegExp, typed: string): Promise<void> {
  const loc = app.page.locator(CFG(label));
  const kind = await loc.evaluate((e) => (e.tagName === 'SELECT' ? 'select' : ((e as HTMLInputElement).type || 'text')), undefined, { timeout: 10000 });
  if (kind === 'select') {
    const opts = await loc.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()));
    const pick = opts.find((o) => want.test(o));
    if (!pick) throw new Error(`Configuration '${label}': no option like ${want} in ${JSON.stringify(opts)}`);
    await app.select(CFG(label), pick, { insideModal: true, note: `${label} = ${pick}` });
  } else if (kind === 'checkbox') {
    const on = want.test('Yes');
    if ((await loc.isChecked()) !== on) await app.click(CFG(label), { insideModal: true, note: `${label} = ${on ? 'Yes' : 'No'}` });
  } else {
    await app.press('Control+a', { target: CFG(label) });
    await app.fill(CFG(label), typed, { insideModal: true, note: `${label} = ${typed}` });
    await app.press('Enter', { target: CFG(label) });
  }
  await app.sleep(1);
  expect(await cfgRead(app, label), `Configuration '${label}' now shows ${want}`).toMatch(want);
}

/** Esc saves and closes the configuration window (careportal 296750); a 'save?' question is answered Yes. */
async function cfgClose(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: save and close the configuration' });
  await app.sleep(1.5);
  await app.click('#btnYes', { insideModal: true, optional: true, ifText: 'save', note: 'Save the configuration? Yes' });
  await app.sleep(3);
}

// ---------------------------------------------------------------- ledgers and vouchers

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group`, saved (as tests/accounting/TC_ACC_002). */
async function newLedger(app: App, name: string, typed: string, group: string): Promise<void> {
  const page = app.page;
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', typed);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${group}"]`, { note: `Account Group ${group}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', group);
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '9876543210', { note: 'Mobile 9876543210' });
  if (group === 'Bank Accounts') {
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No (mandatory for a bank)' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

type Kind = 'payment' | 'receipt';
const TITLE: Record<Kind, string> = { payment: 'Payment', receipt: 'Receipt' };

/** Accounting Trans. > Payment / Receipt: the '<X> Voucher List'. */
async function voucherList(app: App, kind: Kind): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${TITLE[kind]}` });
  await app.waitText(`${TITLE[kind]} Voucher List`);
  await app.sleep(3);
}

/** In the open Ledger Master window: search `name` and take it. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Type an amount key by key into a voucher grid box (the grid keeps only typed keys, as os.typeDigits does). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) {
    await app.press(ch, { target: sel, note: `Amount ${amount}` });
    await app.page.waitForTimeout(250);
  }
}

/**
 * One saved Payment / Receipt voucher: account `ledger`, `amount`. `mode`: 'Cash Account' (default) or a bank ledger;
 * `date`: dd-mm-yyyy other than today (TODO live: the Date box id and whether a back date needs a setting);
 * `inst`: instrument type / number of a bank voucher. Returns the toasts of the save.
 */
async function voucher(app: App, kind: Kind, ledger: string, amount: number,
  o: { mode?: string; date?: string; narration?: string; inst?: { type?: string; no?: string } } = {}): Promise<string> {
  await voucherList(app, kind);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${TITLE[kind]} Voucher`);
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, ifText: 'Preference', note: 'Preferences window: Save' });
  if (o.date) {
    await app.click('input[id^="txtEntryDate"]', { note: 'Voucher date' });
    await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
    await app.fill('input[id^="txtEntryDate"]', o.date, { fixedDate: true, note: `Date ${o.date}` });
    await app.assertValue('input[id^="txtEntryDate"]', o.date, { note: `Date is ${o.date}` });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
    await app.sleep(1.5);
  }
  const mode = o.mode || 'Cash Account';
  if (mode === 'Cash Account') {
    await app.press('Enter', { note: 'Mode: Cash Account' });   // the Mode box offers Cash Account first (os.receiptTo, seen live)
  } else {
    const box = 'input[id^="drpPaymentModeAutocomplete"] >> visible=true';
    await app.click(box, { note: 'Payment / Receipt Mode' });
    await app.press('Control+a', { target: box });
    await app.fill(box, mode, { note: `Mode ${mode}` });
    await app.sleep(2);
    await app.click(`xpath=(//*[self::li or self::button or self::a or @role="option"][normalize-space()=${xq(mode)}])[1]`, { note: `Mode ${mode}` });
  }
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', note: 'Open the ledger window' });
  await pickLedger(app, ledger);
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short Amount 0' });
  await app.sleep(1.5);
  // a Bill By Bill party opens 'Bill Adjustment': nothing ticked, F10 (the amount goes to advance: Yes)
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the ledger window if it opened' });
  if (o.inst?.type) {
    // TODO live: the Inst. Type cell editor (a select or a typed box) of a bank voucher
    await app.dblclick(ROW_CELL(0, 'instype'), { note: 'Inst. Type of row 1' });
    await app.sleep(1);
    const sel = app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="instype"])[1]//select');
    if (await sel.count()) await app.select('xpath=(//div[@row-index="0"]//div[@col-id="instype"])[1]//select', o.inst.type, { note: `Inst. Type ${o.inst.type}` });
    else {
      await app.fill('xpath=(//div[@row-index="0"]//div[@col-id="instype"])[1]//input', o.inst.type, { note: `Inst. Type ${o.inst.type}` });
      await app.press('Enter', { target: 'xpath=(//div[@row-index="0"]//div[@col-id="instype"])[1]//input' });
    }
    await app.sleep(1);
  }
  if (o.inst?.no) {
    await app.dblclick(ROW_CELL(0, 'insno'), { note: 'Inst. No of row 1' });
    await app.fill('#txt-insno-0', o.inst.no, { note: `Inst. No ${o.inst.no}` });
    await app.press('Enter', { target: '#txt-insno-0' });
    await app.sleep(1.5);
    await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'cheque book', note: 'Create cheque book? No' });
  }
  if (o.narration) {
    await app.fill('textarea#remark', o.narration, { optional: true, note: 'Narration' });
    await app.fill('[formcontrolname="narration"]', o.narration, { optional: true, note: 'Narration' });
  }
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: Save' });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, unlessText: 'Successfully', note: 'Save window: Save' });
  await app.waitText('Successfully');
  await app.sleep(1.5);
  const said = await toasts();
  await app.note(`${TITLE[kind]} of ${ledger} ${amount}: ${said}`);
  await os.home(app);
  return said;
}

/**
 * Payment / Receipt list (This Week, or `from`..today through the period filter) -> search `ledger` -> double click its
 * row -> Del Delete -> Yes.
 */
async function deleteVoucher(app: App, kind: Kind, ledger: string, from?: string): Promise<string> {
  await voucherList(app, kind);
  if (from) {
    await app.click("xpath=(//button[normalize-space()='Today' or normalize-space()='Yesterday' or normalize-space()='This Week' or normalize-space()='Last 7 Days' or normalize-space()='This Month' or normalize-space()='Previous Month'])[1]", { note: 'Period filter' });
    await app.sleep(1);
    await app.press('Control+a', { target: '#txtfromDate' });
    await app.fill('#txtfromDate', from, { fixedDate: true, note: `From ${from}` });
    await app.press('Control+a', { target: '#txttoDate' });
    await app.fill('#txttoDate', dmy(today()), { fixedDate: true, note: 'To today' });
    await app.click('#txtApply', { note: 'Apply' });
  } else {
    await app.click('xpath=//*[@id="txtthisweek"]', { optional: true, note: "Date filter 'This Week'" });
  }
  await app.sleep(3);
  await searchList(app, ledger);
  await app.dblclick(`xpath=(${LIST_ROW(ledger)})[1]//div[@col-id="tmp_ledgername"]`, { note: `Open the ${TITLE[kind]} of ${ledger}` });
  await app.sleep(4);
  const toasts = os.watchToasts(app);
  await app.press('Delete', { note: 'Del Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('deleted successfully');
  await app.sleep(2);
  const said = await toasts();
  await os.home(app);
  return said;
}

/**
 * New sale bill for `party` with `item` (typed into the item window), `qty`, rate `rate` (undefined = the item's own
 * rate); returns the Bill No. and the Invoice Value shown at the bottom; saved (os.saveBill: Mode Of Payment SAVE =
 * credit). `create`: the party is made first in Select Party (os.createParty, seen live).
 */
async function itemBill(app: App, party: string, item: string, qty: number, o: { rate?: number; create?: boolean } = {}): Promise<{ no: string; value: number }> {
  await os.newSaleBill(app);
  if (o.create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  if (o.rate !== undefined) {
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', o.rate, { note: `Rate ${o.rate}` });
  }
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate: Enter' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'loss', note: 'Loss alert (below cost): Yes' });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = os.num((await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '')).replace(/^[^\d-]*/, ''));
  await app.note(`Bill ${no}: Invoice Value ${value}`);
  await os.saveBill(app);
  return { no, value };
}
// ---------------------------------------------------------------- end of local helpers

test('Day Book for a previous financial year range does not show current-year bills (MB-034182)', { tag: ['@TC_CACC_009', '@p2', '@reports', '@daybook'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_009', createsData: true });
  const party = os.freshName('QA_Party_CACC_009');
  const fy = fyStart();
  const CUR_FROM = dmy(fy);
  const PREV_FROM = dmy(new Date(fy.getFullYear() - 1, 3, 1));
  const PREV_TO = dmy(new Date(fy.getFullYear(), 2, 31));
  const TODAY = dmy(today());
  let bill = '';
  let prevSales: string[] = [];
  let curSales: string[] = [];
  const t = (d: string) => parseDmy(d).getTime();
  const saleNos = (b: DayBook) => [...new Set(b.rows.filter((x) => /sale/i.test(x.VoucherType) && !/return/i.test(x.VoucherType) && x.VoucherNo).map((x) => x.VoucherNo.split(/\s+/)[0]))];

  /** Sale > Bill list for from..to: the bill numbers listed (the grid is scrolled so every row is drawn). */
  const saleList = async (from: string, to: string): Promise<string[]> => {
    await os.saleBillList(app);
    await app.click("xpath=(//button[normalize-space()='Today' or normalize-space()='Yesterday' or normalize-space()='This Week' or normalize-space()='Last 7 Days' or normalize-space()='This Month' or normalize-space()='Previous Month'])[1]", { note: 'Period filter' });
    await app.sleep(1);
    await app.press('Control+a', { target: '#txtfromDate' });
    await app.fill('#txtfromDate', from, { fixedDate: true, note: `From ${from}` });
    await app.press('Control+a', { target: '#txttoDate' });
    await app.fill('#txttoDate', to, { fixedDate: true, note: `To ${to}` });
    await app.click('#txtApply', { note: 'Apply' });
    await app.sleep(5);
    const nos = (await app.page.evaluate(async () => {
      const seen = new Set<string>();
      const grab = () => document.querySelectorAll('[role=row] [col-id="entryNo"]').forEach((c) => { const v = ((c as HTMLElement).innerText || '').trim(); if (v) seen.add(v); });
      const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
      grab();
      for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
      return [...seen];
    })) as string[];
    await app.note(`Sale > Bill list ${from}..${to}: ${nos.length} bills`);
    await os.home(app);
    return nos;
  };

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 1000, { create: true });
  });

  await test.step("2-4. Click Report in the left menu: the 'Combined Report' window opens; stay on the 'Accounts Report' tab; click 'Day Book': the 'Day Book' window opens (URL /report/daybook/db-default)", async () => {
    await openDayBook(app);
  });

  await test.step('5-6. Press D, From = 01-04 of the previous FY, To = 31-03 of the previous FY, click Ok; count the rows with Type = Sale and note the latest date shown', async () => {
    await dateFilter(app, 'd', PREV_FROM, PREV_TO);
    const b = await readDayBook(app);
    prevSales = saleNos(b);
    const late = b.rows.filter((x) => x.Date && t(dateIn(x.Date)) > t(PREV_TO));
    await app.note(`Previous FY: ${prevSales.length} sale vouchers; dates after ${PREV_TO}: ${JSON.stringify(late.map((x) => x.Date))}`);
    expect(late.map((x) => x.Date), "previous-FY range: no row is dated in the current FY (today's bills are NOT shown)").toEqual([]);
    expect(prevSales, "today's own bill is not shown").not.toContain(bill);
    await os.home(app);
  });

  await test.step('7. In another tab open Sale > Bill list for the same dates and count the bills', async () => {
    const listed = await saleList(PREV_FROM, PREV_TO);
    expect(prevSales.length, 'previous FY: Sale bill count in the Day Book = Sale > Bill list count').toBe(listed.length);
  });

  await test.step('8-9. Back in Day Book press D, From = 01-04 of the current FY, To = today, click Ok; note the earliest date shown and count the Sale rows', async () => {
    await openDayBook(app);
    await dateFilter(app, 'd', CUR_FROM, TODAY);
    const b = await readDayBook(app);
    curSales = saleNos(b);
    const early = b.rows.filter((x) => x.Date && t(dateIn(x.Date)) < t(CUR_FROM));
    expect(early.map((x) => x.Date), 'current-FY range: no row is dated in the previous FY').toEqual([]);
    expect(curSales, "today's own bill is listed in the current FY").toContain(bill);
    await os.home(app);
  });

  await test.step('10. Compare with the Sale > Bill list for the current FY range', async () => {
    const listed = await saleList(CUR_FROM, TODAY);
    expect(curSales.length, 'current FY: Sale bill count in the Day Book = Sale > Bill list count').toBe(listed.length);
  });

  // clean-up: the test bill is deleted
  await os.deleteBill(app, bill);
  await os.home(app);
});
