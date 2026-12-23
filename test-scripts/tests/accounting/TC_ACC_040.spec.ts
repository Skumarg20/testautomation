// TC_ACC_040: Create journal with balanced Cr and Dr entries   (P2; scenario JN-001)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it put Dr first and never compared ledger balances.
// Test data the script makes itself: a NEW Indirect Expenses ledger (QA_Exp_ACC_040_<time>) in place of the sheet's
// 'Additional Charges On Free Items' (a shared default ledger other cases move), so its balance starts at 0;
// row 1 stays the sheet's default ledger 'Cash Account', compared before / after.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Chemist, any trade works).
// Destructive: creates one ledger and one journal voucher in the QA company; the case deletes the voucher (step 13).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

// ---------------------------------------------------------------- local helpers (no lib helper covers the Contra voucher)
// Selectors: accounting/TC_ACC_022 + DATA_ACC_contra_ledgers (Contra list/create and Ledger create, seen live 11-Dec-2026),
// backend/knowledge/e2e_specs/cash-transfer-day-closure.md (Contra, explored live 09-Oct-2026), e2e_specs/ledger-report.md
// (ledger report col-ids) and e2e_specs/accounting-reports.md (Day Book col-ids).
const SIDE_FOLD = 'xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]';
const SIDE_ACC = 'xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]';
const LIST_ROW = (ledger: string) => `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]]`;
const ROW_CELL = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;

/** '500.00 Cr' -> -500, '500.00 Dr' -> 500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group`, saved (steps of DATA_ACC_contra_ledgers). */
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
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (group === 'Bank Accounts') {
    // 'Account No' in Bank Detail is mandatory for a bank ledger (seen live 11-Dec-2026)
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Accounting Trans. > Contra: the 'Contra Voucher List' (opens on today). */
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

/** Search the list (its 'Search here' box) for `text`. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill("input[placeholder^='Search here']:not(#controlRoomSearchField) >> visible=true", text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** Text of a grid row of the open voucher ('' when not drawn). */
async function rowText(app: App, row: number): Promise<string> {
  return ((await app.page.locator(`xpath=(//div[@role="row"][@row-index="${row}"])[1]`).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** The Voucher No. in the header of the open voucher ('' when its box is not found). */
// QUESTION: the header box id of the Contra/Journal 'Voucher No.' is not recorded; [id^="txtVoucherNo"] is from TC_CACC_214.
async function headerVoucherNo(app: App): Promise<string> {
  for (const sel of ['[id^="txtVoucherNo"]', '[formcontrolname="voucherNo"]', '[formcontrolname="entryNo"]']) {
    const box = app.page.locator(`${sel} >> visible=true`).first();
    if (!(await box.count())) continue;
    const v = ((await box.inputValue().catch(() => '')) || (await box.innerText().catch(() => ''))).trim();
    if (v) {
      await app.note(`Voucher No. in the header: ${v}`);
      return v;
    }
  }
  await app.note('Voucher No. box not found in the header');
  return '';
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
  await app.assertVisible(`${ROW_CELL(row, 'ledgerLinkID')}[normalize-space(.)="${name}"]`, { note: `Row ${row + 1} account is ${name}` });
}

/** Type an amount key by key into a voucher grid box (the grid keeps only typed keys, as os.typeDigits does). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) {
    await app.press(ch, { target: sel, note: `Amount ${amount}` });
    await app.page.waitForTimeout(250);
  }
}

/** In a new Contra voucher: Date Enter, row 1 Cr `cash` Credit `amount` Enter (Enter on the date stops on row 1's Cr./Dr. box, seen live). */
async function cashRow(app: App, cash: string, amount: number): Promise<void> {
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today, Enter' });
  await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
  await app.press('Enter', { unlessText: 'Ledger Master', note: 'Row 1 Cr./Dr. stays Cr: Enter opens the account list' });
  await pickLedger(app, 0, cash);
  expect(await rowText(app, 0), 'row 1 Cr./Dr. is Cr').toMatch(/\bCr\b/);
  await app.click(ROW_CELL(0, 'crAmount'), { note: 'Credit of row 1' });
  await app.sleep(1);
  await digits(app, '#txt-crAmount-0', amount);
  await app.assertValue('#txt-crAmount-0', String(amount));
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Credit ${amount}` });
  await app.sleep(1.5);
}

/** Row 2: Cr./Dr. Dr (the app sets the other side of row 1), account `bank` (Inst. Type becomes Cheque), Debit = `amount`. */
async function bankRow(app: App, bank: string, amount: number): Promise<void> {
  await app.press('Enter', { unlessText: 'Ledger Master', note: 'Row 2 Cr./Dr.: Enter opens the account list' });
  await pickLedger(app, 1, bank);
  const r2 = await rowText(app, 1);
  expect(r2, 'row 2 Cr./Dr. is Dr').toMatch(/\bDr\b/);
  expect(r2, 'row 2 Inst. Type became Cheque (bank ledger)').toMatch(/Cheque/i);
  // the app fills Debit with the open amount of row 1; the sheet's "type Debit = amount" is checked as the value shown
  await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`,
    { note: `Row 2 Debit ${amount.toFixed(2)}` });
}

/** Inst. No of row 2, Enter; "Do you want to create cheque book ?" -> No. */
async function instNo(app: App, no: string): Promise<void> {
  await app.click(ROW_CELL(1, 'insno'), { optional: true, note: 'Inst. No of row 2' });
  await app.fill('#txt-insno-1', no, { note: `Inst. No ${no}` });
  await app.press('Enter', { target: '#txt-insno-1' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'Create cheque book? No' });
}

/** F10 / End: waits for the success toast; returns the toasts; ends on the dashboard. */
async function saveVoucher(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End Save' });
  await app.waitText('Successfully');
  await app.sleep(1);
  const said = await toasts();
  await app.note(`Save: ${said}`);
  await os.home(app);
  return said;
}

/** One saved contra: Cr `cash` / Dr `bank` `amount`, Inst. No 123456. Returns the Voucher No. read from the list. */
async function contra(app: App, cash: string, bank: string, amount: number, narration: string): Promise<string> {
  await contraList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Contra Voucher');
  await app.sleep(2);
  await cashRow(app, cash, amount);
  await bankRow(app, bank, amount);
  await instNo(app, '123456');
  await app.fill('textarea#remark', narration, { optional: true, note: 'Narration' });
  await saveVoucher(app);
  return listVoucherNo(app, cash);
}

/** Contra list (today) -> the Voucher No. of the row of `cash` ('' when there is no row). */
async function listVoucherNo(app: App, cash: string): Promise<string> {
  await contraList(app);
  const cell = app.page.locator(`xpath=(${LIST_ROW(cash)})[1]//div[@col-id="voucherNo"]`);
  return ((await cell.innerText().catch(() => '')) || '').trim();
}

/** Contra list -> double-click the row of `cash` (Party Name cell): the voucher opens read-only. */
async function openContra(app: App, cash: string): Promise<void> {
  await contraList(app);
  await searchList(app, cash);
  await app.dblclick(`xpath=(${LIST_ROW(cash)})[1]//div[@col-id="tmp_ledgername"]`, { note: `Open the contra of ${cash}` });
  await app.sleep(4);
  await app.assertVisible('role=button:F3 Modify', { note: 'the voucher view is open' });
}

/** In the open voucher: Del Delete -> Confirmation Yes -> 'deleted successfully'. */
async function deleteOpen(app: App): Promise<void> {
  await app.click('role=button:Del Delete', { note: 'Del Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('deleted successfully');
  await app.sleep(3);
  await os.home(app);
}

type LRow = { Date: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number; Balance: string };

/** Report > Ledger of `name` (Ledger Master list, double-click the name): its rows and closing '₹ Balance' ('' = 0). */
async function ledgerReport(app: App, name: string): Promise<{ rows: LRow[]; closing: string }> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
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
// ---------------------------------------------------------------- end of local helpers

// ---------------------------------------------------------------- local helpers: Journal / Payment / Receipt vouchers
// Selectors: lib/outstandingSteps receiptTo / openReceipt / deleteReceipt (Receipt, seen live 11-Dec-2026),
// lib/outstandingReportSteps journalCrTo (Journal Cr./Dr. cell 'creditOrDebit'), the old AI scripts TC_ACC_040-051
// (#txt-entryDate-0, list col-ids voucherNo / tmp_ledgername / tmp_amount) and om.ledgerBalance (Ledger Master balance).
type Kind = 'journal' | 'payment' | 'receipt';
const TITLE: Record<Kind, string> = { journal: 'Journal', payment: 'Payment', receipt: 'Receipt' };
const VNO_ROW = (vno: string) => `//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${vno}"]]`;

/** Accounting Trans. > Journal / Payment / Receipt: the '<X> Voucher List' (opens on today). */
async function voucherList(app: App, kind: Kind): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${TITLE[kind]}` });
  await app.waitText(`${TITLE[kind]} Voucher List`);
  await app.sleep(3);
}

/** Create/F2 in the open list; a preferences window is answered Save. */
async function newVoucher(app: App, kind: Kind): Promise<void> {
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${TITLE[kind]} Voucher`);
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, ifText: 'Preference', note: 'Preferences window: Save' });
}

/** Cr./Dr. of a Journal row: leave it when it already shows `side`, else choose it (as journalCrTo does). */
async function setSide(app: App, row: number, side: 'Cr' | 'Dr'): Promise<void> {
  const now = ((await app.page.locator(ROW_CELL(row, 'creditOrDebit')).innerText().catch(() => '')) || '').trim();
  if (new RegExp(`^${side}`, 'i').test(now)) {
    await app.note(`Cr./Dr. of row ${row + 1} is ${side}`);
    return;
  }
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr./Dr.' });
  await app.click(ROW_CELL(row, 'creditOrDebit'), { note: `Cr./Dr. of row ${row + 1}` });
  await app.press(side[0], { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  expect(((await app.page.locator(ROW_CELL(row, 'creditOrDebit')).innerText().catch(() => '')) || '').trim(), `row ${row + 1} Cr./Dr. = ${side}`).toMatch(new RegExp(`^${side}`, 'i'));
}

/** Click the Account cell of `row` (the ledger window opens) and take `name`. */
async function accountRow(app: App, row: number, name: string): Promise<void> {
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.click(ROW_CELL(row, 'ledgerLinkID'), { note: `Account cell of row ${row + 1}` });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger window' });
  }
  await pickLedger(app, row, name);
}

/** Type `amount` in the `col` cell (crAmount / drAmount) of `row` and press Enter. */
async function amountCell(app: App, row: number, col: 'crAmount' | 'drAmount', amount: number): Promise<void> {
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(ROW_CELL(row, col), { note: `${col === 'crAmount' ? 'Credit' : 'Debit'} of row ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${col === 'crAmount' ? 'Credit' : 'Debit'} ${amount}` });
  await app.sleep(1.5);
}

type Notice = { text: string; warn: boolean };
/** Collects the notifier toasts from now on, with whether each is a warning (yellow, notifier__notification--warning). */
function watchNotices(app: App): () => Promise<Notice[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __qaN?: Notice[]; __qaNO?: MutationObserver };
    w.__qaN = [];
    w.__qaNO?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').trim();
      const warn = /warning/i.test(String(e.className));
      if (text && !w.__qaN!.some((x) => x.text === text)) w.__qaN!.push({ text, warn });
    });
    w.__qaNO = new MutationObserver(grab);
    w.__qaNO.observe(document.body, { childList: true, subtree: true, attributes: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return ((await page.evaluate(() => (window as unknown as { __qaN?: Notice[] }).__qaN || []).catch(() => [])) as Notice[]);
  };
}

/** Wait (at most `ms`) until a warning toast was seen; returns all notices seen. */
async function warningSeen(app: App, notices: () => Promise<Notice[]>, ms = 6000): Promise<Notice[]> {
  for (let t = 0; t < ms; t += 250) {
    if ((await notices()).some((n) => n.warn)) break;
    await app.page.waitForTimeout(250);
  }
  const got = await notices();
  await app.note(`Toasts: ${JSON.stringify(got)}`);
  return got;
}

/** Rows of the open voucher list (today's range unless changed). */
async function listRows(app: App): Promise<number> {
  return app.page.locator('xpath=//div[@role="row"][.//div[@col-id="voucherNo" or @col-id="tmp_ledgername"]]').count();
}

/** In the open list: date filter 'This Week' (when the list has it). */
async function thisWeek(app: App): Promise<void> {
  await app.click('xpath=//*[@id="txtthisweek"]', { optional: true, note: "Date filter 'This Week'" });
  await app.sleep(3);
}

/** In the open voucher (view): Delete -> Confirmation Yes -> 'deleted successfully'. Returns the toasts. */
async function deleteVoucher(app: App): Promise<string> {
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

/** Ledger Master (Alt+L) balance of `ledger`, signed (Dr +, Cr -); '' = 0. */
async function balance(app: App, ledger: string): Promise<number> {
  const s = await om.ledgerBalance(app, ledger);
  await app.note(`Balance of ${ledger}: '${s}'`);
  return signed(s);
}

/** Payment / Receipt: Mode Cash Account, row 1 account `ledger`, Amount, Short Amount (Enter), narration. */
async function payLine(app: App, ledger: string, amount: number, short: number, narration: string): Promise<void> {
  // the Mode box offers Cash Account first: Enter takes it (os.receiptTo, seen live)
  await app.press('Enter', { note: 'Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger window' });
  await pickLedger(app, 0, ledger);
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(2);
  if (short) await digits(app, '#txt-crAmount-0', short);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Short Amount ${short}` });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the ledger window if it opened' });
  await app.fill('[formcontrolname="narration"]', narration, { optional: true, note: 'Narration' });
  await app.fill('textarea#remark', narration, { optional: true, note: 'Narration' });
}

/** The voucher number shown in the grid (Voucher No. column, needs 'Voucher No. Required ?' = Yes) or the header. */
async function gridVoucherNo(app: App): Promise<string> {
  const v = ((await app.page.locator(ROW_CELL(0, 'voucherNo')).innerText().catch(() => '')) || '').trim();
  if (v) {
    await app.note(`Voucher No. in the grid: ${v}`);
    return v;
  }
  return headerVoucherNo(app);
}

/** Payment / Receipt list (This Week) -> search `ledger` -> double-click its row: the voucher view is open. */
async function openPay(app: App, kind: Kind, ledger: string): Promise<void> {
  await voucherList(app, kind);
  await thisWeek(app);
  await searchList(app, ledger);
  await app.dblclick(`xpath=(${LIST_ROW(ledger)})[1]//div[@col-id="tmp_ledgername"]`, { note: `Open the ${TITLE[kind]} of ${ledger}` });
  await app.sleep(4);
}
// ---------------------------------------------------------------- end of voucher helpers

test('Create journal with balanced Cr and Dr entries',
  { tag: ['@TC_ACC_040', '@p2', '@accounting', '@journal'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_040', createsData: true });
  const CASH = 'Cash Account';
  const exp = os.freshName('QA_Exp_ACC_040');
  const AMOUNT = 500;
  let vno = '';

  // precondition: own Dr ledger (0) and the balances before the test
  await app.useCompany(os.COMPANY);
  await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');
  const cashBefore = await balance(app, CASH);
  const expBefore = await balance(app, exp);

  await test.step('1. Open Accounting Trans. > Journal (the Journal voucher list opens)', async () => {
    await voucherList(app, 'journal');
  });

  await test.step('2. Press Create/F2 to open a new voucher; if a preferences window opens click Save', async () => {
    await newVoucher(app, 'journal');
  });

  await test.step("3. In 'Date' keep today's date (type it as DD-MM-YYYY and press Enter)", async () => {
    await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date = today' });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date Enter' });
    await app.sleep(1.5);
  });

  await test.step("4. In the first grid row set the Cr./Dr. column to 'Cr' (each row starts as Dr)", async () => {
    await setSide(app, 0, 'Cr');
  });

  await test.step("5. In the first grid row click the Account cell, type 'Cash Account' in the search box of the ledger window and click the ledger", async () => {
    await accountRow(app, 0, CASH);
  });

  await test.step('6. In the Credit (Cr.) amount column type 500 and press Enter', async () => {
    await amountCell(app, 0, 'crAmount', AMOUNT);
  });

  await test.step("7. In the second grid row set the Cr./Dr. column to 'Dr' (each row starts as Dr)", async () => {
    await setSide(app, 1, 'Dr');
  });

  await test.step("8. In the second grid row click the Account cell, type 'Additional Charges On Free Items' in the search box of the ledger window and click the ledger", async () => {
    await accountRow(app, 1, exp);
  });

  await test.step('9. In the Debit (Dr.) amount column type 500 and press Enter', async () => {
    await amountCell(app, 1, 'drAmount', AMOUNT);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list of the next row' });
  });

  await test.step("10. In 'Narration' type 'Test credit note balanced'", async () => {
    await app.fill('textarea#remark', 'Test credit note balanced', { optional: true, note: 'Narration' });
  });

  await test.step("11. Note the 'Voucher No.' shown in the header, then press End (Save); if a save window opens click Save", async () => {
    vno = await headerVoucherNo(app);
    expect(vno, 'the header shows a Voucher No.').toBeTruthy();
    const notices = watchNotices(app);
    await app.press('End', { note: 'End (Save)' });
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, unlessText: 'Successfully', note: 'Save window: Save' });
    await app.waitText('Successfully');
    const got = await notices();
    await app.note(`Toasts: ${JSON.stringify(got)}`);
    expect(got.some((n) => /success/i.test(n.text) && !n.warn), 'a green success toast appears and the voucher is saved').toBe(true);
    await os.home(app);   // closes the print window (x) when it opens
    expect(await balance(app, exp) - expBefore, `'Additional Charges On Free Items' (own ledger) moved ${AMOUNT} towards Debit`).toBeCloseTo(AMOUNT, 2);
    expect(await balance(app, CASH) - cashBefore, `'Cash Account' moved ${AMOUNT} towards Credit`).toBeCloseTo(-AMOUNT, 2);
  });

  await test.step("12. Open Accounting Trans. > Journal, set the date filter to 'This Week', search the noted Voucher No. and double-click the row", async () => {
    await voucherList(app, 'journal');
    await thisWeek(app);
    await searchList(app, vno);
    expect(await app.page.locator(`xpath=${VNO_ROW(vno)}`).count(), 'exactly one row with the Voucher No.').toBe(1);
    await app.dblclick(`xpath=(${VNO_ROW(vno)})[1]//div[@col-id="voucherNo"]`, { note: `Open journal ${vno}` });
    await app.sleep(4);
  });

  await test.step('13. Check both ledgers are on the voucher, press Delete and answer Yes', async () => {
    await app.assertVisible(`xpath=//div[@col-id="ledgerLinkID"][normalize-space(.)="${CASH}"]`, { note: `${CASH} in the Account column` });
    await app.assertVisible(`xpath=//div[@col-id="ledgerLinkID"][normalize-space(.)="${exp}"]`, { note: `${exp} in the Account column` });
    const said = await deleteVoucher(app);
    expect(said, 'Delete: a green success toast appears').toMatch(/deleted successfully/i);
    expect(await balance(app, exp), 'own ledger balance back to the value before the test').toBe(expBefore);
    expect(await balance(app, CASH), "'Cash Account' balance back to the value before the test").toBeCloseTo(cashBefore, 2);
  });

  await os.home(app);
});
