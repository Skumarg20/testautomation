// TC_BANK_031: Reconciled balance reconciles: uncleared cheques + bank statement balance = ledger balance; cleared total matches the Bank Book   (P2; BK-31)
// Source: test-cases/library/banking.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a new bank ledger, a new expense ledger, Payment 1000.50 (cheque 100001) and
// Receipt 400.25 (cheque 200002) this month, both un-cleared. Expected values derived from them: ledger closing =
// 400.25 - 1000.50 = 600.25 Cr; after clearing the payment the cleared total is 1000.50 and the un-cleared total 400.25.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's 'QA Billing General', banking is common to all
// trades). The sheet's QA_Bank_1 / QA_Exp_BankCharges are replaced by NEW ledgers of this run, so no other run's
// entries mix into the reconciliation; the bank's Account No is the fake test value 1234567890.
// Safety: requests that could move money, link a bank or send a message are aborted and the test asserts none was tried.
// Live (08-Oct-2026, BK-31): Computer Balance = bank ledger closing (Credit 600.25 when the ledger shows 600.250 Cr);
// after clearing the payment "Bank Balance" showed Debit 1,000.50 (NEEDS DECISION 1: mixed Debit/Credit convention).
// QUESTION: the sign convention of Bank Balance / Difference is undecided, so those two are compared by amount.
// QUESTION: Report > Cash/Bank Books has no recorded bank picker; the cleared total is compared with the bank's own
// ledger report (the same sp_LedgerReport, backend/knowledge/accounts.yaml).
// Destructive: creates two ledgers, two vouchers and one clearing in the QA company; all removed at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers (no lib helper covers banking)
// Selectors: backend/knowledge/e2e_specs/bank-entry-reconciliation.md (Bank Reconciliation, bank Payment / Receipt by
// cheque, cheque-book prompt; seen live 08-Oct-2026 by ai-projects e2e test_bank_reconciliation.py and its page objects
// pages/banking/*), accounting/DATA_ACC_contra_ledgers + accounting/TC_ACC_046 (ledger create, ledger report, seen live
// 11-Dec-2026). A line marked 'TODO live' uses a selector nobody has seen live yet.
const MODAL = 'ngb-modal-window';
/** Obviously fake test account number (Account No is mandatory for a Bank Accounts ledger); no real bank account. */
const FAKE_ACCOUNT_NO = '1234567890';
/** Summary rows under the Bank Reconciliation list (label in the InstrumentType column). */
const SUMMARY = /^(₹\s*Total|₹\s*Difference|Computer Balance|Bank Balance)$/i;
/** Requests that would move money, link a bank or send a message: aborted, and the test asserts none was tried. */
const MONEY_OR_MESSAGE = /(\/upi\b|payout|initiatepayment|paymentgateway|razorpay|paytm|cashfree|payu\b|banklink|linkbank|unlinkbank|bankstatement\/getbankdata|bankgetbalance|icici|whatsapp|sendsms|sendotp|sendmail|sendemail)/i;

type Kind = 'Payment' | 'Receipt';
type BRow = { BillDate: string; DataType: string; LedgerName: string; InstrumentType: string; InstrumentNumber: string;
  Debit: number; Credit: number; ClearingDate: string };

/** Stop here when an earlier app.* step failed (with a clean-up block the app defers that failure). */
function halt(app: App): void {
  if (app.failed) throw new Error('Stopped: an earlier MargBooks step failed (see mb-step-log.txt)');
}

/** Abort every payment / bank-link / message request from now on; returns the list of the ones the app tried. */
async function guardMoney(app: App): Promise<string[]> {
  const tried: string[] = [];
  await app.page.route((u) => MONEY_OR_MESSAGE.test(u.pathname), async (route) => {
    tried.push(`${route.request().method()} ${route.request().url().slice(0, 160)}`);
    await route.abort();
  });
  return tried;
}

/** dd-mm-yyyy of today + n days (the app's date format). */
const day = (n = 0): string => dmy(today(n));

/** A grid cell of the open voucher (ag-Grid row-id / col-id, as the live page objects address it). */
function cell(app: App, row: number, col: string) {
  return app.page.locator('[ref="eBodyContainer"]').first().locator(`[row-id="${row}"] [col-id="${col}"]`);
}

/** Type into a voucher grid cell (opens its editor first) and press Enter. */
async function typeInto(app: App, row: number, col: string, text: string): Promise<void> {
  halt(app);
  const c = cell(app, row, col);
  const input = c.locator('input');
  if (!(await input.isVisible().catch(() => false))) await c.click();
  await input.waitFor({ state: 'visible', timeout: 5000 });
  await input.press('Control+A');
  await input.pressSequentially(text, { delay: 120 });
  await input.press('Enter');
  await app.page.waitForTimeout(1200);
}

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group`, saved (steps of DATA_ACC_contra_ledgers, live). */
async function newLedger(app: App, name: string, typed: string, group: string): Promise<void> {
  halt(app);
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
    // 'Account No' in Bank Detail is mandatory for a bank ledger (seen live 11-Dec-2026); a fake number
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, FAKE_ACCOUNT_NO, { note: 'Account No (fake test value)' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
  halt(app);
}

/** A new bank ledger (group Bank Accounts, Station Others, fake Account No). */
const newBank = (app: App, name: string) => newLedger(app, name, 'Bank', 'Bank Accounts');
/** A new expense ledger (group Indirect Expenses). */
const newExpense = (app: App, name: string) => newLedger(app, name, 'Indirect Exp', 'Indirect Expenses');

/** Accounting Trans. > Payment / Receipt list -> Create/F2: a new voucher is open. */
async function newVoucher(app: App, kind: Kind): Promise<void> {
  halt(app);
  await os.home(app);
  await app.openScreen(kind === 'Payment' ? 'payment' : 'receipt', { note: `Accounting Trans. > ${kind}` });
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${kind} Voucher`);
  await app.sleep(3);
  // the transaction preferences window can open first: Save keeps the defaults (live page object VoucherScreen)
  const frame = app.page.locator('div.frameModal');
  if (await frame.isVisible().catch(() => false)) await frame.getByRole('button', { name: /^save$/i }).first().click();
  halt(app);
}

/** Payment / Receipt Mode: the 'Search here..' combobox of the new voucher (live: drpPaymentModeAutocomplete). */
async function chooseMode(app: App, bank: string): Promise<void> {
  halt(app);
  const box = app.page.getByRole('combobox', { name: 'Search here..' }).first();
  if ((await box.inputValue().catch(() => '')) !== bank) {
    await box.click();
    await box.press('Control+A');
    await box.pressSequentially(bank, { delay: 60 });
    await app.page.getByRole('listbox').getByRole('option', { name: bank, exact: true }).click();
  }
  await expect(box, `Mode is ${bank}`).toHaveValue(bank);
}

/** In the open Ledger Master window: search `name` and take it. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
  halt(app);
}

/** Account of row 1: click the cell (Space opens the list when it did not open), pick the ledger. */
async function chooseAccount(app: App, name: string): Promise<void> {
  halt(app);
  await cell(app, 0, 'ledgerLinkID').click();
  await app.sleep(1.5);
  if (!(await os.seen(app, 'Ledger Master'))) await app.page.keyboard.press('Space');
  await pickLedger(app, name);
  await expect(cell(app, 0, 'ledgerLinkID'), `Account is ${name}`).toHaveText(new RegExp(`^\\s*${name}\\s*$`));
}

/** The prompt "Do you want to create cheque book ?" if it shows within `ms` ('' when not). */
async function chequeBookPrompt(app: App, ms = 3000): Promise<string> {
  const q = app.page.locator(`${MODAL}, div.modal-new`).filter({ hasText: /create cheque book/i }).last();
  if (!(await q.waitFor({ state: 'visible', timeout: ms }).then(() => true, () => false))) return '';
  return ((await q.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** Answer the open Yes/No prompt (#btnYes / #btnNo, both aria-label "Close", so found by id). */
async function answer(app: App, which: 'Yes' | 'No'): Promise<void> {
  await app.page.locator(`${MODAL} #btn${which}, div.active.modal-new #btn${which}`).filter({ visible: true }).first().click();
  await app.sleep(1.5);
}

/** Inst. No of row 1: double-click opens its editor (#txt-insno-0, max 6 chars), type, Enter. Returns the cheque-book prompt ('' = none). */
async function typeChequeNo(app: App, no: string): Promise<string> {
  halt(app);
  await cell(app, 0, 'insno').dblclick();
  const ed = app.page.locator('#txt-insno-0');
  await ed.waitFor({ state: 'visible', timeout: 5000 });
  await ed.press('Control+A');
  await ed.pressSequentially(no, { delay: 100 });
  await ed.press('Enter');
  return chequeBookPrompt(app);
}

/** Short Amount (crAmount) 0 when the cell is offered; an account list that opens after it is closed. */
async function shortAmountZero(app: App): Promise<void> {
  halt(app);
  if (await cell(app, 0, 'crAmount').isVisible().catch(() => false)) await typeInto(app, 0, 'crAmount', '0');
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  if (await os.seen(app, 'Ledger Master')) await app.press('Escape', { note: 'Close the account list' });
  await app.sleep(1);
}

/** End saves; a save-confirm frame is answered Save. Returns the toasts; ends on the dashboard. */
async function saveVoucher(app: App, kind: Kind): Promise<string> {
  halt(app);
  const toasts = os.watchToasts(app);
  await app.press('End', { note: 'Save (End)' });
  await app.sleep(1.5);
  const frame = app.page.locator('div.frameModal');
  if (await frame.isVisible().catch(() => false)) await frame.getByRole('button', { name: /^save$/i }).first().click();
  await expect.poll(toasts, { timeout: 50000, message: `${kind} Voucher Saved Successfully` }).toMatch(new RegExp(`${kind} Voucher Saved Successfully`, 'i'));
  const said = await toasts();
  await app.note(`Save: ${said}`);
  await os.home(app);
  return said;
}

/** One saved bank voucher by cheque: Mode = bank, Account, Amount, Inst. No (cheque-book prompt answered No), Short 0, End. */
async function bankVoucher(app: App, kind: Kind, bank: string, account: string, amount: number, cheque: string,
  o: { date?: string } = {}): Promise<void> {
  await newVoucher(app, kind);
  await chooseMode(app, bank);
  if (o.date) {
    // TODO live: the date of a Payment/Receipt is the entryDate cell of row 1 (live page object enter_row_date)
    await typeInto(app, 0, 'entryDate', o.date);
  }
  await chooseAccount(app, account);
  await typeInto(app, 0, 'drAmount', amount.toFixed(2));
  if (await typeChequeNo(app, cheque)) await answer(app, 'No');
  await shortAmountZero(app);
  await saveVoucher(app, kind);
}

// ---------------------------------------------------------------- Bank Reconciliation (route /banking/reconciliation)

/** Bank Reconciliation, Select Bank, optional From / To typed, Enter in To (the list loads only on Enter in To). */
async function openBrs(app: App, bank: string, from?: string, to?: string): Promise<void> {
  halt(app);
  const page = app.page;
  await os.home(app);
  await app.goto('/banking/reconciliation', { note: 'Accounting Trans. > Bank Reconciliation' });
  await app.waitText('Bank Reconciliation');
  await app.sleep(2);
  await page.locator('select#searchItems').selectOption({ label: bank });
  await app.sleep(1);
  const boxes = page.getByRole('main').getByRole('textbox');
  for (const [i, v] of [[0, from], [1, to]] as [number, string | undefined][]) {
    if (!v) continue;
    // TODO live: the From / To boxes take a typed dd-mm-yyyy
    await boxes.nth(i).click();
    await boxes.nth(i).press('Control+A');
    await boxes.nth(i).pressSequentially(v, { delay: 80 });
  }
  await boxes.nth(1).click();
  await boxes.nth(1).press('Enter');
  await app.sleep(4);
  halt(app);
}

/** Every row of the reconciliation grid: entries and the summary rows (Computer Balance, Bank Balance, ...). */
async function brsGrid(app: App): Promise<BRow[]> {
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, string>[] = [];
    document.querySelectorAll('[ref="eBodyContainer"] [row-id], .ag-floating-bottom [row-id], .ag-floating-top [row-id]').forEach((r) => {
      const o: Record<string, string> = {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        o[c.getAttribute('col-id')!] = ((inp ? inp.value : (c as HTMLElement).innerText) || '').trim();
      });
      if (Object.values(o).some((v) => v)) out.push(o);
    });
    return out;
  })) as Record<string, string>[];
  return raw.map((r) => ({ BillDate: r.BillDate || '', DataType: r.DataType || '', LedgerName: r.LedgerName || '',
    InstrumentType: r.InstrumentType || '', InstrumentNumber: r.InstrumentNumber || '', Debit: os.num(r.Debit),
    Credit: os.num(r.Credit), ClearingDate: r.ClearingDateSelectedDate || '' }));
}

/** The entry rows (summary rows left out). */
async function brsRows(app: App): Promise<BRow[]> {
  const rows = (await brsGrid(app)).filter((r) => !SUMMARY.test(r.InstrumentType.trim()) && (r.DataType || r.LedgerName));
  await app.note(`Reconciliation rows: ${JSON.stringify(rows)}`);
  return rows;
}

/** A summary row: Debit - Credit (debit positive), and the raw sides. */
async function brsSummary(app: App, label: RegExp): Promise<{ debit: number; credit: number }> {
  const r = (await brsGrid(app)).find((x) => label.test(x.InstrumentType.trim()));
  expect(r, `summary row ${label} is shown`).toBeTruthy();
  await app.note(`${label}: Debit ${r!.Debit} Credit ${r!.Credit}`);
  return { debit: r!.Debit, credit: r!.Credit };
}

/** The grid row of an entry: its Trans.Type and its ledger. */
function entryRow(app: App, kind: string, ledger: string) {
  const p = app.page;
  return p.locator('[ref="eBodyContainer"] [row-id]').filter({ has: p.locator('[col-id="DataType"]', { hasText: kind }) }).filter({ hasText: ledger });
}

/** Clearing Date of the entry: type `date` (none = Enter on the empty box fills today), Enter. Returns the toasts. */
async function clearEntry(app: App, kind: string, ledger: string, date?: string): Promise<string> {
  halt(app);
  const row = entryRow(app, kind, ledger);
  await expect(row, `${kind} of ${ledger} is listed`).toHaveCount(1, { timeout: 30000 });
  const c = row.locator('[col-id="ClearingDateSelectedDate"]');
  await c.click();
  const input = c.locator('input');
  const toasts = os.watchToasts(app);
  if (date) {
    await input.press('Control+A');
    await input.pressSequentially(date, { delay: 100 });
  }
  await input.press('Enter');
  await app.sleep(3);
  const said = await toasts();
  await app.note(`Clearing Date ${date || '(Enter: today)'} on the ${kind} of ${ledger}: ${said || '(no message)'}`);
  return said;
}

/** Empty the Clearing Date and leave the cell (Enter would fill today again; live BK-23). */
async function unclearEntry(app: App, kind: string, ledger: string): Promise<void> {
  const c = entryRow(app, kind, ledger).first().locator('[col-id="ClearingDateSelectedDate"]');
  await c.click();
  const input = c.locator('input');
  await input.fill('');
  await input.dispatchEvent('change');
  await app.page.getByRole('main').getByRole('heading', { name: 'Bank Reconciliation' }).click();
  await app.sleep(3);
}

/** The 'E Cleared Entry' / 'U Un-Cleared Entry' views (links of the screen). */
async function brsView(app: App, view: 'E Cleared Entry' | 'U Un-Cleared Entry'): Promise<void> {
  halt(app);
  await app.page.getByRole('main').getByRole('link', { name: view }).click();
  await app.sleep(3);
}

// ---------------------------------------------------------------- ledger report and clean-up

type LRow = { Date: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number; Balance: string };

/** Report > Ledger of `name` (Ledger Master list, double-click the name): its rows and closing balance (TC_ACC_046). */
async function ledgerReport(app: App, name: string): Promise<{ rows: LRow[]; closing: string }> {
  halt(app);
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input#SearchBox', name, { note: `Search ${name}` });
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
  const rows = all.filter((r) => !/^total$/i.test(r.Date.trim()) && /\d{2}-\d{2}-\d{4}/.test(r.Date) && (r.VoucherNo || r.VoucherType));
  const closing = total?.Balance || (rows.length ? rows[rows.length - 1].Balance : '');
  await app.note(`Ledger ${name}: ${JSON.stringify(rows)} closing '${closing}'`);
  return { rows, closing };
}

/** '600.250 Cr' -> -600.25, '600.25 Dr' -> 600.25 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/**
 * Clean-up of what the case made with its OWN new bank ledger: every clearing removed (a reconciled voucher cannot be
 * deleted), every voucher of the bank deleted from the bank's ledger report (Del Delete, Yes; live BK-15 teardown),
 * then the ledgers deleted (Ledger Master row Delete, Yes). Each failure is logged, never hidden from the log.
 */
async function undoBank(app: App, bank: string, ledgers: string[]): Promise<void> {
  const page = app.page;
  const tryNote = async (what: string, fn: () => Promise<void>) => {
    try { await fn(); } catch (e) { await app.note(`CLEAN-UP left ${what}: ${String(e).split('\n')[0]}`).catch(() => undefined); }
  };
  await tryNote('clearings', async () => {
    await openBrs(app, bank);
    await brsView(app, 'E Cleared Entry');
    for (const r of (await brsRows(app)).filter((x) => x.ClearingDate)) await unclearEntry(app, r.DataType, r.LedgerName);
  });
  for (let i = 0; i < 25; i++) {
    let left = false;
    await tryNote(`vouchers of ${bank}`, async () => {
      const { rows } = await ledgerReport(app, bank);
      const v = rows.find((x) => x.VoucherNo);
      if (!v) return;
      left = true;
      await page.getByRole('gridcell', { name: v.VoucherNo, exact: true }).first().dblclick();
      await app.sleep(4);
      await page.getByRole('button', { name: /Delete$/ }).last().click();
      await app.sleep(1.5);
      await answer(app, 'Yes');
      await app.waitText('deleted successfully');
      await app.sleep(2);
    });
    if (!left) break;
  }
  for (const name of ledgers) {
    await tryNote(`ledger ${name}`, async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
      await app.fill('input#SearchBox', name, { note: `Search ${name}` });
      await app.sleep(3);
      // TODO live: the row's Delete button of the Ledger Master list (live page object master_list.py)
      const row = page.getByRole('row').filter({ has: page.getByRole('gridcell', { name, exact: true }) });
      await row.getByRole('button', { name: 'Delete' }).first().click();
      await app.sleep(1.5);
      await answer(app, 'Yes');
      await app.waitText('Deleted Successfully');
      await app.sleep(2);
    });
  }
  await os.home(app).catch(() => undefined);
}

test('Reconciled balance reconciles → payment 1000.50 + receipt 400.25 → Computer Balance = ledger closing 600.25 Cr → clear the payment → Bank Balance 1000.50, Difference 400.25 = un-cleared total → cleared total matches the bank book',
  { tag: ['@TC_BANK_031', '@p2', '@banking', '@reconciliation'] }, async ({ app }) => {

  app.meta({ id: 'TC_BANK_031', createsData: true });
  const bank = os.freshName('QA_Bank_BANK_031');
  const exp = os.freshName('QA_Exp_BANK_031');
  const tried = await guardMoney(app);
  const PAYMENT = 1000.5;
  const RECEIPT = 400.25;
  let closing = 0;
  let computer = 0;
  try {
    await test.step('Preconditions: new bank ledger with Payment 1000.50 (cheque 100001) and Receipt 400.25 (cheque 200002) this month, both un-cleared', async () => {
      await app.useCompany(os.COMPANY);
      await newBank(app, bank);
      await newExpense(app, exp);
      await bankVoucher(app, 'Payment', bank, exp, PAYMENT, '100001');
      await bankVoucher(app, 'Receipt', bank, exp, RECEIPT, '200002');
    });

    await test.step('1. Open Report > Ledger for QA_Bank_1, current month; note the closing balance', async () => {
      const r = await ledgerReport(app, bank);
      closing = signed(r.closing);
      expect(closing, 'closing = 400.25 - 1000.50 = 600.25 Cr').toBeCloseTo(RECEIPT - PAYMENT, 2);
    });

    await test.step('2-3. Open Accounting Trans. > Bank Reconciliation, QA_Bank_1, current month, Enter in To; read the "Computer Balance" row (Debit / Credit)', async () => {
      await openBrs(app, bank);
      const c = await brsSummary(app, /^Computer Balance$/i);
      computer = c.debit - c.credit;
      expect(computer, 'Computer Balance = bank ledger closing balance (Credit 600.25)').toBeCloseTo(closing, 2);
      const b = await brsSummary(app, /^Bank Balance$/i);
      expect(Math.abs(b.debit - b.credit), 'Bank Balance before any clearing = 0 (changes only by cleared entries)').toBeCloseTo(0, 2);
    });

    let bankBal = 0;
    let diff = 0;
    await test.step('4. Clear the payment (Enter in its Clearing Date) and read "Bank Balance" and "Difference"', async () => {
      expect(await clearEntry(app, 'Payment', exp), 'payment cleared').toMatch(/Record Updated Successfully/i);
      await openBrs(app, bank);
      const b = await brsSummary(app, /^Bank Balance$/i);
      const d = await brsSummary(app, /^₹\s*Difference$/i);
      bankBal = Math.abs(b.debit - b.credit);
      diff = Math.abs(d.debit - d.credit);
      expect(bankBal, 'Bank Balance changes only by the cleared entry: 1000.50').toBeCloseTo(PAYMENT, 2);
      expect(diff, 'Difference = Computer Balance - Bank Balance = un-cleared total 400.25').toBeCloseTo(RECEIPT, 2);
      const c = await brsSummary(app, /^Computer Balance$/i);
      expect(c.debit - c.credit, 'Computer Balance unchanged by clearing').toBeCloseTo(computer, 2);
    });

    await test.step('5. Check: Bank Balance + un-cleared items = Computer Balance', async () => {
      // books view: bank side -1000.50 (paid out) + un-cleared receipt +400.25 = -600.25 = Computer Balance
      expect(-bankBal + diff, 'Bank Balance + un-cleared items = Computer Balance').toBeCloseTo(computer, 2);
      await brsView(app, 'E Cleared Entry');
      const cleared = (await brsRows(app)).filter((r) => r.ClearingDate);
      const clearedTotal = cleared.reduce((s, r) => s + r.Debit + r.Credit, 0);
      expect(clearedTotal, 'cleared total = the cleared payment 1000.50').toBeCloseTo(PAYMENT, 2);
      const book = await ledgerReport(app, bank);
      const pay = book.rows.filter((r) => r.VoucherType === 'Payment');
      expect(pay.length, 'one payment in the bank book').toBe(1);
      expect(pay[0].Credit, 'cleared total matches the bank book (payment out of the bank)').toBeCloseTo(clearedTotal, 2);
    });
  } finally {
    await app.cleanup(async () => { await undoBank(app, bank, [exp, bank]); });
  }
  expect(tried, 'no payment, bank-link or message request was tried').toEqual([]);
});
