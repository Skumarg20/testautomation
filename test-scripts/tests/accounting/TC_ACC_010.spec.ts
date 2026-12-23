// TC_ACC_010: A non cash/bank ledger is not offered / refused in contra   (P2; scenario CT-10)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Sundry Debtors ledger (QA_Party_ACC_010_<time>, the sheet's QA_Party_Debtor)
// and a NEW Bank Accounts ledger (QA_Bank_ACC_010_<time>) for row 2.
// Data notes: company QA GST Billing General (os.COMPANY). Seen live 11-Dec-2026 (DATA_ACC_contra_ledgers): the Contra
// account list showed only cash and bank ledgers. The sheet's step 5 runs only when the debtor IS offered (a defect):
// then Save must be refused and nothing posted to the debtor.
// Destructive: creates two ledgers; a voucher is only attempted when the app offers the debtor (defect path).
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

test('A non cash/bank ledger is not offered / refused in contra',
  { tag: ['@TC_ACC_010', '@p2', '@accounting', '@contra'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_010', createsData: true });
  const party = os.freshName('QA_Party_ACC_010');
  const bank = os.freshName('QA_Bank_ACC_010');
  const AMOUNT = 100;
  let offered = false;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, party, 'Sundry Deb', 'Sundry Debtors');
    await newLedger(app, bank, 'Bank', 'Bank Accounts');
  });

  await test.step('2. Open Accounting Trans. > Contra and press F2 (Create/F2)', async () => {
    await contraList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Contra Voucher');
    await app.sleep(2);
  });

  await test.step('3. Row 1: keep Cr, click Account and type "QA_Party" in the ledger popup', async () => {
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today, Enter' });
    await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
    await app.press('Enter', { unlessText: 'Ledger Master', note: 'Row 1 Cr./Dr. stays Cr: Enter opens the account list' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
    await app.sleep(3);
  });

  await test.step('4. Look at the ledgers offered in the popup', async () => {
    const hit = app.page.locator(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${party}"]`);
    offered = (await hit.count()) > 0 && (await hit.first().isVisible().catch(() => false));
    await app.screenshot('TC_ACC_010_popup');
    await app.note(`The debtor ${party} is ${offered ? 'OFFERED (defect)' : 'not offered'} in the contra account popup`);
    // the same search finds a bank ledger: the popup's search itself works
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', bank, { insideModal: true, note: `Search ${bank}` });
    await app.sleep(3);
    await app.assertVisible(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${bank}"]`, { note: 'a Bank Accounts ledger is offered' });
    expect.soft(offered, 'the account popup offers only Cash-in-Hand and Bank Accounts ledgers; the debtor is not in the list').toBe(false);
  });

  await test.step('5. If QA_Party_Debtor is offered: pick it, Credit = 100; Row 2: Dr QA_Bank_Contra, Debit = 100, Inst. No 123456; press F10 / End', async () => {
    if (!offered) {
      await app.note('The debtor is not offered: step 5 is not needed');
      return;
    }
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${party}"]`, { insideModal: true, note: `Ledger ${party}` });
    await app.press('Enter');
    await app.sleep(2.5);
    await app.click(ROW_CELL(0, 'crAmount'), { note: 'Credit of row 1' });
    await digits(app, '#txt-crAmount-0', AMOUNT);
    await app.press('Enter', { target: '#txt-crAmount-0' });
    await app.sleep(1.5);
    await bankRow(app, bank, AMOUNT);
    await instNo(app, '123456');
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End Save' });
    await app.sleep(4);
    const said = await toasts();
    await app.note(`Save with the debtor answered: ${said || '(nothing)'}`);
    expect(said, 'Save must be refused when a debtor is on a contra').not.toMatch(/Saved Successfully/i);
  });

  // leave the form without saving; nothing is posted to the debtor
  await os.home(app);
  const r = await ledgerReport(app, party);
  expect(r.rows.length, 'nothing is posted to the debtor').toBe(0);
  expect(signed(r.closing), 'the debtor balance stays 0').toBe(0);
  await os.home(app);
});
