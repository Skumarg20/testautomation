// TC_BANK_007: Payment by bank with a cheque number from the cheque book; earlier payments were made before the book was saved   (P2; scenario BK-07)
// Source: test-cases/library/banking.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General": banking is common to all trades).
// Test data the script makes itself: a NEW bank ledger (QA_Bank_BANK_007_<time>), a NEW expense ledger
// (QA_Exp_BANK_007_<time>, Indirect Expenses) for QA_Exp_BankCharges; the precondition payments 000001 and 000002 (100 each,
// cheque-book prompt answered No) and then the cheque book 000001-000050 (as TC_BANK_006) are made by the script.
// Data notes: Available = 50 - 3 used = 47. QUESTION: the status words / columns of the cheque grid are not confirmed
// (sheet: UNVERIFIED); the check reads each cheque's row text for "Regular" / "Available".
// Destructive: creates two ledgers, a cheque book and three payments; the payments are deleted at the end.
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

// ---------------------------------------------------------------- Cheque Book Management (/banking/chequebook)
// Code (newmarg-webangular20 AddChequeBookComponent): Receiving Date, Bank (typeahead), ChequeFrom, ChequeTo, TotalCheque
// (read-only), save POST chequebook/save; duplicate / range checked on keydown (Chequeduplicate / Chequevalidate).
// Cheque statuses (system-kb banking.md): Available 1, Regular 2, Pdc 3, Advance 4, Cancelled 5, Outdated 6, Dishonored 0.
// TODO live: none of these boxes has been seen in a run yet.
const CB_WIN = '(//ngb-modal-window)[last()]';

/** Banking > Cheque Management: the 'Cheque Book Management' list. */
async function chequeBooks(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/banking/chequebook');
  await app.waitText('Cheque Book Management');
  await app.sleep(3);
}

/** Create / F2 -> Add Cheque Book: Receiving Date today, Bank, From, To (Enter after each). Returns Total Cheques box. */
async function fillChequeBook(app: App, bank: string, from: string, to: string): Promise<{ total: string; totalEditable: boolean }> {
  await app.press('F2', { note: 'Create / F2' });
  await app.waitText('Cheque Book');
  await app.sleep(2);
  await app.assertValue(`xpath=(${CB_WIN}//input[contains(@class,"mat-datepicker-input")])[1]`, '{today}', { note: 'Receiving Date: today' });
  const bankBox = `xpath=(${CB_WIN}//input[not(@formcontrolname="ChequeFrom") and not(@formcontrolname="ChequeTo") and not(@formcontrolname="TotalCheque") and not(contains(@class,"mat-datepicker-input")) and not(@type="hidden")])[1]`;
  await app.click(bankBox, { insideModal: true, note: 'Bank' });
  await app.fill(bankBox, bank, { insideModal: true, note: `Bank ${bank}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[@role="option"][contains(normalize-space(.),"${bank}")] | //ngb-typeahead-window//button[contains(normalize-space(.),"${bank}")])[1]`, { insideModal: true, note: `Pick ${bank}` });
  await app.sleep(1);
  await app.click(`xpath=${CB_WIN}//input[@formcontrolname="ChequeFrom"]`, { insideModal: true });
  await digits(app, `xpath=${CB_WIN}//input[@formcontrolname="ChequeFrom"]`, from);
  await app.press('Enter', { target: `xpath=${CB_WIN}//input[@formcontrolname="ChequeFrom"]`, note: `Cheque From ${from}` });
  await app.sleep(1);
  await app.click(`xpath=${CB_WIN}//input[@formcontrolname="ChequeTo"]`, { insideModal: true });
  await digits(app, `xpath=${CB_WIN}//input[@formcontrolname="ChequeTo"]`, to);
  await app.press('Enter', { target: `xpath=${CB_WIN}//input[@formcontrolname="ChequeTo"]`, note: `Cheque To ${to}` });
  await app.sleep(1.5);
  const tot = app.page.locator(`xpath=${CB_WIN}//input[@formcontrolname="TotalCheque"]`).first();
  const total = ((await tot.inputValue().catch(() => '')) || '').trim();
  const totalEditable = await tot.isEditable().catch(() => false);
  await app.note(`Total Cheques ${total} (editable: ${totalEditable})`);
  return { total, totalEditable };
}

/** A saved cheque book `from`-`to` for `bank`. Returns the save message. */
async function chequeBook(app: App, bank: string, from: string, to: string): Promise<string> {
  await chequeBooks(app);
  await fillChequeBook(app, bank, from, to);
  const said = await f10(app);
  await os.home(app);
  return said;
}

/** Every grid row text of the open Cheque Book Management screen (all grids, scrolled so every row is drawn). */
async function chequeGridRows(app: App): Promise<string[]> {
  const rows = (await app.page.evaluate(async () => {
    const seen: Record<string, string> = {};
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window')) return;
      const roots = [...document.querySelectorAll('.ag-root')];
      const k = roots.indexOf(r.closest('.ag-root') as Element) + ':' + r.getAttribute('row-index');
      const t = ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) seen[k] = t;
    });
    grab();
    for (const v of [...document.querySelectorAll('.ag-body-viewport')] as HTMLElement[]) {
      for (let y = 0; y <= v.scrollHeight; y += 200) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 200)); grab(); }
    }
    return Object.values(seen);
  })) as string[];
  await app.note(`Cheque Book Management rows: ${JSON.stringify(rows).slice(0, 2000)}`);
  return rows;
}

/** Cheque Management list -> click the book of `bank` (its cheque detail grid fills). TODO live: how a book is selected. */
async function openBook(app: App, bank: string, from: string): Promise<string[]> {
  await chequeBooks(app);
  await app.click(`xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${bank}")]][.//div[contains(normalize-space(.),"${from}")]])[1]`, { note: `Cheque book ${bank} from ${from}` });
  await app.sleep(3);
  return chequeGridRows(app);
}

/** The cheque-detail row of cheque `no` (a row that has the number and a status word). */
function chequeRow(rows: string[], no: string): string {
  return rows.find((t) => new RegExp(`(^|\\D)${no}(\\D|$)`).test(t) && /available|regular|pdc|advance|cancel|outdated|dishono/i.test(t)) || '';
}
// ---------------------------------------------------------------- end of local helpers

test("Payment by bank with a cheque number from the cheque book; earlier payments were made before the book was saved",
  { tag: ['@TC_BANK_007', '@p2', '@banking', '@cheque-book'] }, async ({ app }) => {
  app.meta({ id: 'TC_BANK_007', createsData: true });
  const outside = await blockOutsideCalls(app);
  const bank = os.freshName('QA_Bank_BANK_007');
  const exp = os.freshName('QA_Exp_BANK_007');
  await app.useCompany(os.COMPANY);
  await newLedger(app, bank, 'Bank', 'Bank Accounts');
  await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');
  // precondition: two payments by cheque BEFORE the book exists, then the book
  for (const no of ['000001', '000002']) {
    expect(await bankVoucher(app, 'payment', bank, exp, 100, { inst: no }), `precondition payment ${no}`).toMatch(/Payment Voucher Saved Successfully/i);
  }
  expect(await chequeBook(app, bank, '000001', '000050'), 'precondition: cheque book 000001-000050').toMatch(/success/i);
  let rows: string[] = [];

  await test.step('1. Open Accounting Trans. > Payment; the Payment voucher list opens', async () => {
    await voucherList(app, 'payment');
  });

  await test.step('2. Press F2 (or click Create/F2) to open a new Payment voucher', async () => {
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Payment Voucher');
    await app.sleep(3);
  });

  await test.step('3. Date: keep today (dd-mm-yyyy) and press Enter', async () => {
    await app.assertValue('input[id^="txtEntryDate"]', '{today}');
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  });

  await test.step(`4. Payment Mode ("Search here.." box, default "Cash Account"): press Space, pick QA_Bank_1, press Enter`, async () => {
    await bankMode(app, bank);
  });

  await test.step('5. Account: QA_Exp_BankCharges; Inst. Type Cheque; Inst. No: type 000003, press Enter', async () => {
    await account(app, exp);
    expect(await rowText(app, 0), 'Inst. Type Cheque').toMatch(/Cheque/i);
    await instNo(app, 0, '000003');
    expect(await chequeBookAsked(app, 'No'), 'no "Do you want to create cheque book ?" for 000003 (inside an existing book)').toBe(false);
  });

  await test.step('6. Amount: 100, press F10 / End to save', async () => {
    if (await amount(app, 100)) await os.adjSave(app, 'Yes');
    expect(await f10(app), 'the payment saves').toMatch(/Payment Voucher Saved Successfully/i);
    await os.home(app);
  });

  await test.step('7. Open Banking > Cheque Management and select the QA_Bank_1 book', async () => {
    rows = await openBook(app, bank, '000001');
    await app.screenshot('TC_BANK_007_book');
  });

  await test.step('8. Look at the cheque detail grid: status of 000001, 000002, 000003 and the count of available cheques', async () => {
    for (const no of ['000001', '000002', '000003']) {
      const r = chequeRow(rows, no);
      expect(r, `cheque ${no} is used (Regular)`).toMatch(/Regular/i);
      expect(r, `cheque ${no} is not Available`).not.toMatch(/Available/i);
    }
    const all = Array.from({ length: 50 }, (_, i) => String(i + 1).padStart(6, '0'));
    const available = all.filter((no) => /Available/i.test(chequeRow(rows, no)));
    expect(available.length, 'Available count = 47 of 50').toBe(47);
  });

  for (const r of (await ledgerReport(app, exp)).rows.filter((x) => /Payment/i.test(x.VoucherType))) await deleteVoucher(app, exp, r.VoucherNo);

  expect(outside(), 'no payment-gateway / bank-link / SMS / e-mail call was made').toEqual([]);
  await os.home(app);
});
