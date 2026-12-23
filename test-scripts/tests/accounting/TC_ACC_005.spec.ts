// TC_ACC_005: Modify a Contra Voucher; the ledgers show the new amount   (P2; scenario CT-05)
// 18-Dec-2026 manual-QA review (Need Correction): added 'Debit = Credit' before the update and the Ledger report check of
// the Credit 750 entry (cash) and the Debit 750 entry (bank), as the reviewer's steps 7, 11 and 12.
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it made its own 505 contra on the shared QA_Bank_Contra /
// QA_Cash_Contra (bank on row 1), modified it to 755 and never read a balance.
// Test data the script makes itself: a NEW Cash-in-Hand ledger (QA_Cash_ACC_005_<time>), a NEW Bank Accounts ledger
// (QA_Bank_ACC_005_<time>) and the precondition contra of 500 (Cr cash / Dr bank) - the sheet's "do TC_ACC_001 first"
// is done here, so nothing depends on another case.
// Data notes: company QA GST Billing General (os.COMPANY). Fresh ledgers start at 0, so "750 lower than before the first
// save" is cash 750 Cr and bank 750 Dr. Modify (F3) lets both amounts be retyped (seen live 09-Oct-2026, knowledge).
// Destructive: creates two ledgers and one contra voucher in the QA company; the voucher is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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
  // live 19-Dec-2026: ag-grid draws a row in several containers (pinned / centre); the first one was empty, so the texts of
  // every part of the row are joined
  return ((await app.page.locator(`xpath=//div[@role="row"][@row-index="${row}"][not(ancestor::ngb-modal-window)]`).allInnerTexts().catch(() => [] as string[])).join(' ')).replace(/\s+/g, ' ').trim();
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
  // live 19-Dec-2026: Ctrl+A did not select the pre-filled '0.00' (500 became 5000.00): the box is emptied first
  await app.page.locator(sel).first().fill('').catch(() => undefined);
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

test('Modify a Contra Voucher → own cash + bank ledgers, contra 500 → Contra list: open the voucher → F3 Modify → row 1 cash Credit 750, row 2 bank Debit 750 (Dr = Cr) → F10 Update: success message, list ₹ 750.00, same Voucher No. → Report > Ledger: cash has the Credit entry 750, bank the Debit entry 750',
  { tag: ['@TC_ACC_005', '@p2', '@accounting', '@contra'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_005', createsData: true });
  const cash = os.freshName('QA_Cash_ACC_005');
  const bank = os.freshName('QA_Bank_ACC_005');
  const FIRST = 500;
  const NEW = 750;
  let vno = '';
  let said = '';

  // precondition: own ledgers (balance 0) and a saved contra of 500 today
  await app.useCompany(os.COMPANY);
  await newLedger(app, cash, 'Cash', 'Cash-in-Hand');
  await newLedger(app, bank, 'Bank', 'Bank Accounts');
  vno = await contra(app, cash, bank, FIRST, `QA cash deposit into ${bank}`);
  expect(vno, 'the precondition contra of 500 is saved').toBeTruthy();

  await test.step('1. Open Accounting Trans. > Contra', async () => {
    await contraList(app);
  });

  await test.step('2. Search QA_Cash_Contra and double-click its row (Party Name cell) to open the voucher', async () => {
    await openContra(app, cash);
  });

  await test.step('3. Press F3 / click "Modify"', async () => {
    await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
    await app.sleep(2);
  });

  await test.step('4. Row 1 (QA_Cash_Contra): select the Credit amount, type 750, press Enter', async () => {
    await app.click(ROW_CELL(0, 'crAmount'), { note: 'Credit of row 1' });
    await app.sleep(1);
    await digits(app, '#txt-crAmount-0', NEW);
    await app.press('Enter', { target: '#txt-crAmount-0', note: `Credit ${NEW}` });
    await app.sleep(1.5);
  });

  await test.step('5. Row 2 (QA_Bank_Contra): select the Debit amount, type 750, press Enter', async () => {
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list if Enter opened it' });
    await app.click(ROW_CELL(1, 'drAmount'), { note: 'Debit of row 2' });
    await app.sleep(1);
    await digits(app, '#txt-drAmount-1', NEW);
    await app.press('Enter', { target: '#txt-drAmount-1', note: `Debit ${NEW}` });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list if Enter opened it' });
  });

  await test.step('5b (review step 7). Verify that the Debit and Credit amounts are equal', async () => {
    const cr = os.num(await app.page.locator(ROW_CELL(0, 'crAmount')).innerText().catch(() => ''));
    const dr = os.num(await app.page.locator(ROW_CELL(1, 'drAmount')).innerText().catch(() => ''));
    await app.note(`row 1 Credit ${cr}, row 2 Debit ${dr}`);
    expect(cr, `row 1 (cash) Credit = ${NEW}`).toBe(NEW);
    expect(dr, `row 2 (bank) Debit = ${NEW}`).toBe(NEW);
  });

  await test.step('6. Press F10 / End to save (Update)', async () => {
    said = await saveVoucher(app);
    expect(said, 'a success toast is shown after the update').toMatch(/Successfully/i);
    await contraList(app);
    await searchList(app, cash);
    const row = app.page.locator(`xpath=(${LIST_ROW(cash)})[1]`);
    const amt = ((await row.locator('xpath=.//div[@col-id="tmp_amount"]').first().innerText().catch(() => '')) || '').replace(/,/g, '');
    expect(amt, `the list shows ₹ Amount ${NEW.toFixed(2)} for the voucher`).toContain(NEW.toFixed(2));
    const no = ((await row.locator('xpath=.//div[@col-id="voucherNo"]').first().innerText().catch(() => '')) || '').trim();
    expect(no, 'the Voucher No. is unchanged').toBe(vno);
  });

  await test.step('7. Open Report > Ledger for QA_Cash_Contra and for QA_Bank_Contra', async () => {
    const c = await ledgerReport(app, cash);
    const b = await ledgerReport(app, bank);
    // fresh ledgers: "before the first save" = 0
    expect(signed(c.closing), `cash balance is ${NEW} lower than before the first save (not ${FIRST}, not ${FIRST + NEW})`).toBe(-NEW);
    expect(signed(b.closing), `bank balance is ${NEW} higher`).toBe(NEW);
    const cRows = c.rows.filter((x) => /Contra/i.test(x.VoucherType));
    const bRows = b.rows.filter((x) => /Contra/i.test(x.VoucherType));
    expect(cRows.length, 'the cash ledger has one Contra line (modified, not added)').toBe(1);
    expect(cRows[0]?.Credit, `${cash} (QA_Cash_Contra): the updated Credit entry is ${NEW}`).toBe(NEW);
    expect(bRows.length, 'the bank ledger has one Contra line').toBe(1);
    expect(bRows[0]?.Debit, `${bank} (QA_Bank_Contra): the updated Debit entry is ${NEW}`).toBe(NEW);
  });

  // clean-up: the contra is deleted
  await openContra(app, cash);
  await deleteOpen(app);
  await os.home(app);
});
