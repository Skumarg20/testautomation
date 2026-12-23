// TC_BANK_024: Contra between two banks (bank A and bank B), reconcile bank B for the month the contra was posted   (P2; scenario BK-24)
// Source: test-cases/library/banking.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General": banking is common to all trades).
// Test data the script makes itself: NEW bank ledgers QA_Bank1_BANK_024_<time> (bank A) and QA_Bank2_BANK_024_<time> (bank B)
// and the contra Cr bank A / Dr bank B 2,000 with Inst. No 300003 on both lines (as TC_BANK_004).
// Data notes: Bank Reconciliation shows money out of the bank in Debit and money in under Credit (live 08-Oct-2026: a
// payment in Debit, a receipt in Credit), so "2,000 out" for bank A = Debit 2,000 and "2,000 in" for bank B = Credit 2,000.
// QUESTION (Q4): the intended rule is not decided; the sheet's expected (listed for both banks) is asserted. Expected 2
// ("each bank can clear its own side") is checked by clearing bank B and seeing bank A still un-cleared.
// Destructive: creates two ledgers and one contra; at the end the clearing date is removed and the contra deleted.
// Banking safety: no real bank, account, money or payment. The bank ledgers are new test ledgers with a fake Account No
// (1234567890); calls to a payment gateway / payout / UPI / bank link / SMS / WhatsApp / OTP / e-mail are aborted and the
// test asserts at the end that none was even tried.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers (no lib helper covers bank vouchers)
// Selectors: backend/knowledge/e2e_specs/bank-entry-reconciliation.md (bank Payment / Receipt, Bank Reconciliation: seen
// live 08-Oct-2026), e2e_specs/cash-transfer-day-closure.md (Contra: seen live 09-Oct-2026), accounting/TC_ACC_002 (ledger
// create, ledger report, Day Book) and the menu routes of the login's menu data. "TODO live:" = not confirmed by a run yet.
const MODAL = 'ngb-modal-window';
const ROW_CELL = (row: number, col: string) => `xpath=(//div[@row-index="${row}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;
/** Obviously fake account number for the test bank ledgers (no real bank account is ever used). */
const FAKE_ACCOUNT_NO = '1234567890';

/** '500.00 Cr' -> -500, '500.00 Dr' -> 500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);
/** dd-mm-yyyy of today + `days` */
const day = (days = 0): string => om.dayDash(days);

/**
 * Calls a banking screen must never make from a test: payment gateway / payout / UPI, bank link or bank balance,
 * SMS / WhatsApp / OTP / e-mail. They are aborted and kept, so the test asserts at the end that none was even tried.
 */
const OUTSIDE = /razorpay|cashfree|payu|paytm|phonepe|\/upi|payout|bankgetbalance|getbankdata|bankstatementonline|connectbank|whatsapp|sendsms|smssend|sendotp|\/otp|sendmail|sendemail/i;
async function blockOutsideCalls(app: App): Promise<() => string[]> {
  const hits: string[] = [];
  await app.page.route(OUTSIDE, async (route) => {
    hits.push(`${route.request().method()} ${route.request().url()}`);
    await route.abort();
  });
  return () => [...hits];
}

async function until(app: App, check: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await check()) return true;
    await app.page.waitForTimeout(250);
  }
  return check();
}

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group` (steps of DATA_ACC_contra_ledgers / TC_ACC_002). A Bank
 *  Accounts ledger needs Station "Others" and an Account No (else "Invalid StationLinkID"): both are always filled for it. */
async function newLedger(app: App, name: string, typed: string, group: string): Promise<void> {
  const page = app.page;
  const bank = group === 'Bank Accounts';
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
  if (bank || (await page.locator('#ddlstation').isVisible().catch(() => false))) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (bank) {
    await app.fill('#txtAccountNo', FAKE_ACCOUNT_NO, { note: 'Account No (fake)' });
    await app.assertValue('#txtAccountNo', FAKE_ACCOUNT_NO);
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** In the open Ledger Master window: search `name` and take it for grid row `row`. */
async function pickLedger(app: App, row: number, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible(`${ROW_CELL(row, 'ledgerLinkID')}[contains(normalize-space(.),"${name}")]`, { note: `Row ${row + 1} account is ${name}` });
}

/** Type a value key by key into a voucher grid box (the grid keeps only typed keys, as os.typeDigits does). */
async function digits(app: App, sel: string, value: string | number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(value)) {
    await app.press(ch, { target: sel, note: `Type ${value}` });
    await app.page.waitForTimeout(250);
  }
}

/** Text of a grid row of the open voucher ('' when not drawn). */
async function rowText(app: App, row: number): Promise<string> {
  return ((await app.page.locator(`xpath=(//div[@role="row"][@row-index="${row}"][not(ancestor::ngb-modal-window)])[1]`).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** F10 / End on the open voucher; returns the toasts and window texts it caused (no wait for success). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  await until(app, async () => !!(await toasts()), 10000);
  await app.sleep(1);
  const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  await app.note(`F10: ${said || '(no message)'}`);
  return said;
}

/** "Do you want to create cheque book ?" after a cheque number: answered `answer`. Returns whether it was asked. */
async function chequeBookAsked(app: App, answer: 'No' | 'Yes' = 'No'): Promise<boolean> {
  const asked = await until(app, () => os.seen(app, 'create cheque book'), 3000);
  if (asked) await app.click(`${MODAL} #btn${answer} >> visible=true`, { insideModal: true, note: `Create cheque book? ${answer}` });
  await app.sleep(1);
  return asked;
}

type LRow = { Date: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number; Balance: string };

/** Ledger Master list -> double-click `name`: its ledger report (route report/ledger) is open. */
async function openLedgerReport(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
}

/** Report > Ledger of `name`: its rows and the closing '₹ Balance' ('' = 0; a ledger with no voucher has no Total row). */
async function ledgerReport(app: App, name: string): Promise<{ rows: LRow[]; closing: string }> {
  await openLedgerReport(app, name);
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, string>[] = [];
    document.querySelectorAll('[role=row]').forEach((r) => {
      if (r.closest('.ag-header') || !((r as HTMLElement).innerText || '').trim()) return;
      const o: Record<string, string> = {};
      r.querySelectorAll('[col-id]').forEach((c) => { o[c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
      out.push(o);
    });
    return out;
  })) as Record<string, string>[];
  const all = raw.map((r) => ({ Date: r.Date || '', VoucherNo: r.VoucherNo || '', VoucherType: r.VoucherType || '',
    Debit: os.num(r.Debit), Credit: os.num(r.Credit), Balance: r.ClosingBalance || '' }));
  const total = all.find((r) => /^total$/i.test(r.Date.trim()));
  const rows = all.filter((r) => !/^total$/i.test(r.Date.trim()) && (r.VoucherNo || r.VoucherType));
  const closing = total?.Balance || (rows.length ? rows[rows.length - 1].Balance : '');
  await app.note(`Ledger ${name}: ${JSON.stringify(rows)} closing '${closing}'`);
  await os.home(app);
  return { rows, closing };
}

/** The Voucher No. of the one voucher of type `type` in the (fresh) ledger `name`; fails when there is not exactly one. */
async function onlyVoucherNo(app: App, name: string, type: RegExp): Promise<string> {
  const rows = (await ledgerReport(app, name)).rows.filter((r) => type.test(r.VoucherType));
  expect(rows.length, `one ${type.source} voucher in the ledger of ${name}`).toBe(1);
  return rows[0].VoucherNo;
}

/** Ledger report of `ledger` -> double-click the Voucher No. `vno`: the voucher opens read-only (live-seen way to open). */
async function openFromLedger(app: App, ledger: string, vno: string): Promise<void> {
  await openLedgerReport(app, ledger);
  await app.dblclick(`xpath=(//div[@role="row"]//div[@col-id="VoucherNo"][normalize-space(.)="${vno}"])[1]`, { note: `Open voucher ${vno}` });
  await app.sleep(4);
  await app.assertVisible('role=button:F3 Modify', { note: 'the voucher view is open' });
}

/** In the open voucher: Del Delete (+ Yes when the confirmation comes). Returns the toasts / window texts. */
async function tryDelete(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('role=button:Del Delete', { note: 'Del Delete' });
  const asked = () => os.seen(app, 'Are you sure you want to delete');
  await until(app, async () => !!(await toasts()) || (await asked()), 6000);
  // live 08-Oct-2026: a refusal can come before the confirmation; the confirmation is answered only when it is there
  if (await asked()) await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Confirmation: Yes' });
  await until(app, async () => !!(await toasts()), 8000);
  await app.sleep(1);
  const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  await app.note(`Delete: ${said || '(no message)'}`);
  return said;
}

/** Clean-up: open voucher `vno` from the ledger report of `ledger` and delete it (must succeed). */
async function deleteVoucher(app: App, ledger: string, vno: string): Promise<void> {
  await openFromLedger(app, ledger, vno);
  expect(await tryDelete(app), `clean-up: voucher ${vno} is deleted`).toMatch(/deleted successfully/i);
  await os.home(app);
}

// ---------------------------------------------------------------- Payment / Receipt in bank mode
type Kind = 'payment' | 'receipt';
const TITLE: Record<Kind, string> = { payment: 'Payment', receipt: 'Receipt' };
const MODE = 'input[id^="drpPaymentModeAutocomplete"] >> visible=true';
const LIST_ROW = (ledger: string) => `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]]`;

/** Accounting Trans. > Payment / Receipt: the voucher list (opens on today's date). */
async function voucherList(app: App, kind: Kind): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${TITLE[kind]}` });
  await app.waitText(`${TITLE[kind]} Voucher List`);
  await app.sleep(3);
}

/** From the list: Create/F2 -> a new voucher. */
async function newVoucher(app: App, kind: Kind): Promise<void> {
  await voucherList(app, kind);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${TITLE[kind]} Voucher`);
  await app.sleep(3);
}

/** Payment / Receipt Mode ("Search here..", default Cash Account): the bank ledger `bank` is picked. TODO live: the pick. */
async function bankMode(app: App, bank: string): Promise<void> {
  await app.click(MODE, { note: 'Mode box ("Search here..")' });
  await app.press('Control+a', { target: MODE });
  await app.press('Space', { target: MODE, note: 'Space: the list of modes' });
  await app.fill(MODE, bank, { note: `Mode ${bank}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[@role="option"][contains(normalize-space(.),"${bank}")] | //ngb-typeahead-window//button[contains(normalize-space(.),"${bank}")])[1]`, { note: `Pick ${bank}` });
  await app.sleep(1);
  await app.press('Enter', { target: MODE, note: 'Enter' });
  await app.sleep(2);
  expect(await app.page.locator(MODE).first().inputValue(), 'the mode shows the bank ledger').toContain(bank);
}

/** Line 1 Account = `name` (Space opens the Ledger Master list). */
async function account(app: App, name: string): Promise<void> {
  await app.click(ROW_CELL(0, 'ledgerLinkID'), { note: 'Account of line 1' });
  await app.sleep(1);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, 0, name);
}

/** Inst. No of line `row`: double-click the cell, type `no`, Enter (max 6 characters). */
async function instNo(app: App, row: number, no: string): Promise<void> {
  await app.dblclick(ROW_CELL(row, 'insno'), { note: `Inst. No of line ${row + 1}` });
  await app.sleep(1);
  await app.fill(`#txt-insno-${row}`, no, { note: `Inst. No ${no}` });
  await app.assertValue(`#txt-insno-${row}`, no);
  await app.press('Enter', { target: `#txt-insno-${row}` });
  await app.sleep(1.5);
}

/** Inst. Type of line `row` (a select in the cell: Cheque, D.D., RTGS, NEFT, IMPS, N/A). TODO live: the cell editor. */
async function instType(app: App, row: number, type: string): Promise<void> {
  await app.dblclick(ROW_CELL(row, 'instype'), { note: `Inst. Type of line ${row + 1}` });
  await app.sleep(1);
  await app.select(`xpath=(//div[@row-index="${row}"]//div[@col-id="instype"]//select)[1]`, type, { note: `Inst. Type ${type}` });
  await app.press('Enter', { target: `xpath=(//div[@row-index="${row}"]//div[@col-id="instype"]//select)[1]`, optional: true });
  await app.sleep(1);
  expect(await rowText(app, row), `line ${row + 1} Inst. Type ${type}`).toContain(type);
}

/** Amount of line 1 (the Dr / Cr amount column of a single-entry voucher is drAmount), Enter; then Enter on the short
 *  amount (crAmount, when shown). Returns whether a Bill Adjustment window opened. */
async function amount(app: App, value: string | number): Promise<boolean> {
  await app.click(ROW_CELL(0, 'drAmount'), { note: 'Amount of line 1' });
  await app.sleep(1);
  await digits(app, '#txt-drAmount-0', value);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${value}` });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
  const adj = await until(app, () => os.seen(app, 'Bill Adjustment'), 6000);
  await app.note(adj ? 'A Bill Adjustment window opened' : 'No Bill Adjustment window');
  return adj;
}

/** Text of the list row of `ledger` in the open Payment / Receipt list ('' when there is none). */
async function listRow(app: App, ledger: string): Promise<string> {
  return ((await app.page.locator(`xpath=(${LIST_ROW(ledger)})[1]`).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** One saved bank voucher: mode `bank`, account `ledger` (no Bill Adjustment, e.g. an expense ledger), Inst. No `inst`
 *  (cheque) or Inst. Type `type` (e.g. NEFT), amount `amt`. Returns the save message; ends on the dashboard. */
async function bankVoucher(app: App, kind: Kind, bank: string, ledger: string, amt: string | number, o: { inst?: string; type?: string } = {}): Promise<string> {
  await newVoucher(app, kind);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  await bankMode(app, bank);
  await account(app, ledger);
  if (o.type) await instType(app, 0, o.type);
  if (o.inst) {
    await instNo(app, 0, o.inst);
    if (kind === 'payment') await chequeBookAsked(app, 'No');
  }
  if (await amount(app, amt)) await os.adjSave(app, 'Yes');
  const said = await f10(app);
  await os.home(app);
  return said;
}

// ---------------------------------------------------------------- Contra
const SIDE_FOLD = 'xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]';
const SIDE_ACC = 'xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]';
const CONTRA_ROW = (ledger: string) => `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]]`;

/** Accounting Trans. > Contra: the 'Contra Voucher List' (opens on today). Side-menu steps of accounting/TC_ACC_022 (live). */
async function contraList(app: App): Promise<void> {
  await os.home(app);
  await app.click(SIDE_FOLD, { note: 'Side menu: Purchase (folds the other groups)' });
  await app.sleep(2);
  await app.click(SIDE_ACC, { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]', { note: 'Accounting Trans. > Contra' });
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
}

/** Create/F2 in the Contra list: a new contra (Date = today, Voucher No. filled). */
async function newContra(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Contra Voucher');
  await app.sleep(2);
  await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date defaults to today' });
}

/**
 * Contra line `row` (0 = row 1, which starts as Cr; the app makes row 2 the other side): account `ledger`, Inst. No
 * `inst` for a bank line ("create cheque book?" -> No), then the amount on the line's side.
 */
async function contraLine(app: App, row: number, ledger: string, amt: number, inst?: string): Promise<void> {
  if (row === 0) {
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today, Enter' });
    await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
    await app.press('Enter', { unlessText: 'Ledger Master', note: 'Row 1 Cr./Dr. stays Cr: Enter opens the account list' });
  } else {
    await app.press('Enter', { unlessText: 'Ledger Master', note: `Row ${row + 1} Cr./Dr.: Enter opens the account list` });
  }
  await pickLedger(app, row, ledger);
  const side = row === 0 ? 'Cr' : 'Dr';
  expect(await rowText(app, row), `row ${row + 1} Cr./Dr. is ${side}`).toMatch(new RegExp(`\\b${side}\\b`));
  if (inst) {
    await instNo(app, row, inst);
    await chequeBookAsked(app, 'No');
  }
  const col = row === 0 ? 'crAmount' : 'drAmount';
  await app.click(ROW_CELL(row, col), { note: `${side === 'Cr' ? 'Credit' : 'Debit'} of row ${row + 1}` });
  await app.sleep(1);
  await digits(app, `#txt-${col}-${row}`, amt);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amt}` });
  await app.sleep(1.5);
}

/** One saved contra Cr `cr` / Dr `dr` `amt` (Inst. No on each bank line given in `inst`). Returns the save message. */
async function contra(app: App, cr: string, dr: string, amt: number, inst: { cr?: string; dr?: string } = {}, narration = ''): Promise<string> {
  await contraList(app);
  await newContra(app);
  await contraLine(app, 0, cr, amt, inst.cr);
  await contraLine(app, 1, dr, amt, inst.dr);
  if (narration) await app.fill('textarea#remark', narration, { note: 'Narration' });
  const said = await f10(app);
  await os.home(app);
  return said;
}

/** Text of the Contra list row whose Party Name is `ledger` ('' when none; the list must be open). */
async function contraRowText(app: App, ledger: string): Promise<string> {
  return ((await app.page.locator(`xpath=(${CONTRA_ROW(ledger)})[1]`).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

type DRow = { Ledger: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number };

/** Report > Day Book (/report/daybook/db-default, opens on today): every line (the grid is scrolled to draw all rows). */
async function dayBook(app: App): Promise<DRow[]> {
  await os.home(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(5);
  const raw = (await app.page.evaluate(async () => {
    const seen: Record<string, Record<string, string>> = {};
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const k = (r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : '') + r.getAttribute('row-index');
      seen[k] = seen[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t) seen[k][c.getAttribute('col-id')!] = t; });
    });
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    grab();
    for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
    return Object.values(seen);
  })) as Record<string, string>[];
  const rows = raw.map((r) => ({ Ledger: r.Ledger || '', VoucherNo: r.VoucherNo || '', VoucherType: r.VoucherType || '',
    Debit: os.num(r.Debit), Credit: os.num(r.Credit) }));
  await os.home(app);
  return rows;
}

// ---------------------------------------------------------------- Bank Reconciliation (/banking/reconciliation)
// Live 08-Oct-2026: bank = select#searchItems; From / To date boxes (default the current month), the list loads only
// after Enter in To; grid col-ids BillDate, DataType, LedgerName, InstrumentType, InstrumentNumber, Debit, Credit,
// ClearingDateSelectedDate; summary rows carry their label in InstrumentType; clearing date box
// #txt-ClearingDateSelectedDate-<row>; toast "Record Updated Successfully."; links "E Cleared Entry", "U Un-Cleared Entry".
const BR_DATE = (n: 1 | 2) => `xpath=(//input[contains(@class,"mat-datepicker-input")][not(ancestor::div[contains(@class,"ag-row")])][not(ancestor::ngb-modal-window)])[${n}]`;
const BR_ROW = (inst: string) => `//div[@role="row"][@row-index][not(ancestor::*[contains(@class,"ag-floating")])][.//div[@col-id="InstrumentNumber" and normalize-space(.)="${inst}"]]`;
type BRow = { BillDate: string; DataType: string; LedgerName: string; InstrumentType: string; InstrumentNumber: string; Debit: number; Credit: number; Clearing: string };

/** Accounting Trans. > Bank Reconciliation, Select Bank `bank`, From / To (kept when not given), Enter in To. */
async function recon(app: App, bank: string, range: { from?: string; to?: string } = {}): Promise<void> {
  await os.home(app);
  await app.goto('/banking/reconciliation');
  await app.waitText('Bank Reconciliation');
  await app.sleep(3);
  await app.select('select#searchItems', bank, { note: `Select Bank ${bank}` });
  await app.sleep(1.5);
  await reconRange(app, range);
}

/** From / To of the open Bank Reconciliation (TODO live: the two date boxes), then Enter in To loads the list. */
async function reconRange(app: App, range: { from?: string; to?: string } = {}): Promise<void> {
  if (range.from) {
    await app.click(BR_DATE(1), { note: 'From' });
    await app.press('Control+a', { target: BR_DATE(1) });
    await app.fill(BR_DATE(1), range.from, { fixedDate: true, note: `From ${range.from}` });
  }
  await app.click(BR_DATE(2), { note: 'To' });
  if (range.to) {
    await app.press('Control+a', { target: BR_DATE(2) });
    await app.fill(BR_DATE(2), range.to, { fixedDate: true, note: `To ${range.to}` });
  }
  await app.press('Enter', { target: BR_DATE(2), note: 'Enter in To: the list loads' });
  await app.sleep(4);
}

/** Every row of the reconciliation grid (summary rows apart). */
async function reconRows(app: App): Promise<{ rows: BRow[]; summary: Record<string, string>[]; heads: string[] }> {
  const raw = (await app.page.evaluate(() => {
    const out: { f: boolean; c: Record<string, string> }[] = [];
    document.querySelectorAll('[role=row]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window')) return;
      const c: Record<string, string> = {};
      r.querySelectorAll('[col-id]').forEach((x) => {
        const inp = x.querySelector('input') as HTMLInputElement | null;
        c[x.getAttribute('col-id')!] = ((inp ? inp.value : '') || (x as HTMLElement).innerText || '').trim();
      });
      if (Object.values(c).some((v) => v)) out.push({ f: !!r.closest('[class*="ag-floating"]'), c });
    });
    const heads = [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
      .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter((t) => t);
    return { out, heads };
  })) as { out: { f: boolean; c: Record<string, string> }[]; heads: string[] };
  const isSum = (c: Record<string, string>) => /total|difference|computer balance|bank balance/i.test(c.InstrumentType || '');
  const rows = raw.out.filter((r) => !r.f && !isSum(r.c)).map(({ c }) => ({ BillDate: c.BillDate || '', DataType: c.DataType || '',
    LedgerName: c.LedgerName || '', InstrumentType: c.InstrumentType || '', InstrumentNumber: c.InstrumentNumber || '',
    Debit: os.num(c.Debit), Credit: os.num(c.Credit), Clearing: c.ClearingDateSelectedDate || '' }));
  const summary = raw.out.filter((r) => r.f || isSum(r.c)).map((r) => r.c);
  await app.note(`Bank Reconciliation rows: ${JSON.stringify(rows).slice(0, 1500)} summary ${JSON.stringify(summary).slice(0, 600)}`);
  return { rows, summary, heads: raw.heads };
}

/** Clearing Date of the row with Inst.No `inst`: `date` typed (null = Enter on the empty box). Returns the toasts. */
async function setClearing(app: App, inst: string, date: string | null): Promise<string> {
  const idx = await app.page.locator(`xpath=(${BR_ROW(inst)})[1]`).getAttribute('row-index', { timeout: 10000 });
  const cell = `xpath=(${BR_ROW(inst)})[1]//div[@col-id="ClearingDateSelectedDate"]`;
  const box = `#txt-ClearingDateSelectedDate-${idx}`;
  const toasts = os.watchToasts(app);
  await app.click(cell, { note: `Clearing Date of Inst.No ${inst}` });
  await app.sleep(1);
  if (!(await app.page.locator(box).count())) await app.dblclick(cell, { note: 'Open the date box' });
  if (date) await digits(app, box, date);
  await app.press('Enter', { target: box, note: date ? `Clearing Date ${date}` : 'Enter on the empty Clearing Date' });
  await until(app, async () => !!(await toasts()), 8000);
  await app.sleep(1.5);
  return toasts();
}

/** Empty the Clearing Date of the row with Inst.No `inst` and leave the cell WITHOUT Enter (click the heading). */
async function emptyClearing(app: App, inst: string): Promise<string> {
  const idx = await app.page.locator(`xpath=(${BR_ROW(inst)})[1]`).getAttribute('row-index', { timeout: 10000 });
  const cell = `xpath=(${BR_ROW(inst)})[1]//div[@col-id="ClearingDateSelectedDate"]`;
  const box = `#txt-ClearingDateSelectedDate-${idx}`;
  const toasts = os.watchToasts(app);
  await app.click(cell, { note: `Clearing Date of Inst.No ${inst}` });
  await app.sleep(1);
  if (!(await app.page.locator(box).count())) await app.dblclick(cell, { note: 'Open the date box' });
  await app.press('Control+a', { target: box });
  await app.press('Backspace', { target: box, note: 'Delete the date' });
  await app.click('xpath=(//*[normalize-space(text())="Bank Reconciliation"])[1]', { note: 'Click outside the cell (the heading)' });
  await until(app, async () => !!(await toasts()), 6000);
  await app.sleep(1.5);
  return toasts();
}

/** The "E Cleared Entry" / "U Un-Cleared Entry" view link. */
async function reconView(app: App, view: 'cleared' | 'uncleared'): Promise<void> {
  const sel = view === 'cleared'
    ? 'xpath=(//*[self::a or self::button][contains(normalize-space(.),"Cleared Entry") and not(contains(normalize-space(.),"Un"))])[1]'
    : 'xpath=(//*[self::a or self::button][contains(normalize-space(.),"Un-Cleared Entry") or contains(normalize-space(.),"Un-cleared Entry")])[1]';
  await app.click(sel, { note: view === 'cleared' ? 'E Cleared Entry' : 'U Un-Cleared Entry' });
  await app.sleep(4);
}
// ---------------------------------------------------------------- end of local helpers

test("Contra between two banks (bank A and bank B), reconcile bank B for the month the contra was posted",
  { tag: ['@TC_BANK_024', '@p2', '@banking', '@reconciliation'] }, async ({ app }) => {
  app.meta({ id: 'TC_BANK_024', createsData: true });
  const outside = await blockOutsideCalls(app);
  const bankA = os.freshName('QA_Bank1_BANK_024');
  const bankB = os.freshName('QA_Bank2_BANK_024');
  await app.useCompany(os.COMPANY);
  await newLedger(app, bankA, 'Bank', 'Bank Accounts');
  await newLedger(app, bankB, 'Bank', 'Bank Accounts');
  expect(await contra(app, bankA, bankB, 2000, { cr: '300003', dr: '300003' }), 'precondition: the contra between the banks').toMatch(/Saved Successfully/i);
  const vno = await onlyVoucherNo(app, bankA, /Contra/i);

  await test.step('1. Open Accounting Trans. > Bank Reconciliation, Select Bank QA_Bank_1, current month, Enter in To', async () => {
    await recon(app, bankA);
  });

  await test.step('2. Look for the Contra row (Inst.No 300003)', async () => {
    const r = (await reconRows(app)).rows.filter((x) => x.InstrumentNumber === '300003');
    expect(r.length, 'the contra is listed for bank A (MB-029837 / MBC-6083 if not)').toBe(1);
    expect(r[0].DataType, 'Trans.Type Contra').toMatch(/Contra/i);
    expect(r[0].Debit, 'bank A: 2,000 out').toBe(2000);
  });

  await test.step('3. Change Select Bank to QA_Bank_2 and press Enter in To', async () => {
    await app.select('select#searchItems', bankB, { note: `Select Bank ${bankB}` });
    await app.sleep(1.5);
    await reconRange(app);
  });

  await test.step('4. Look for the same Contra row', async () => {
    const r = (await reconRows(app)).rows.filter((x) => x.InstrumentNumber === '300003');
    expect(r.length, 'the contra is listed for bank B (MB-029837 / MBC-6083 if not)').toBe(1);
    expect(r[0].DataType, 'Trans.Type Contra').toMatch(/Contra/i);
    expect(r[0].Credit, 'bank B: 2,000 in').toBe(2000);
  });

  await test.step('(expected 2) Each bank can clear its own side independently', async () => {
    expect(await setClearing(app, '300003', day(0)), 'bank B side cleared').toMatch(/Record Updated Successfully/i);
    await recon(app, bankA);
    const a = (await reconRows(app)).rows.find((x) => x.InstrumentNumber === '300003');
    expect(a, 'bank A side is still in its un-cleared list').toBeTruthy();
    expect(a!.Clearing, 'bank A side has no clearing date').toBe('');
  });

  await recon(app, bankB);
  await reconView(app, 'cleared');
  await emptyClearing(app, '300003');
  await deleteVoucher(app, bankA, vno);

  expect(outside(), 'no payment-gateway / bank-link / SMS / e-mail call was made').toEqual([]);
  await os.home(app);
});
