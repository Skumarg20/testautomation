// TC_CACC_120: Instrument types Cheque, D.D., RTGS, NEFT, IMPS and N/A are offered for bank lines   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet (no recording of the Contra screen).
// Company: QA Billing General (the sheet's company).
// Selectors: voucher grid cells as the other voucher specs (#txt-ledgerLinkID-<n>, #txt-crAmount-<n>, Inst. Type select
// #txt-instype-<n>, col-id instype); the Contra route /transaction/voucher/contra/55 follows the other voucher routes of
// lib/data/screens.json (backend/knowledge/accounts.yaml: Contra = type 55). TODO live: the route and the Contra list title.
// Test data the script makes itself: a NEW Bank Accounts ledger (QA_Bank_CACC_120_<time>, Account No 1234567890, as the
// live-run DATA_ACC_contra_ledgers) for QA_Bank_1; the Dr side is the company's 'Cash Account' (the sheet's 'Cash').
// Destructive: creates a ledger and a contra of 100; the contra is deleted at the end; the payment is left unsaved (Esc).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';
const TYPES = ['Cheque', 'D.D.', 'RTGS', 'NEFT', 'IMPS', 'N/A'];
const CONTRA = '/transaction/voucher/contra/55';

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  if (groupLabel === 'Bank Accounts') {
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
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

/** Cr/Dr and account of voucher line `row`. */
async function lineAccount(app: App, row: number, side: 'Dr' | 'Cr', ledger: string): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
}

async function lineAmount(app: App, row: number, side: 'Dr' | 'Cr', amount: number): Promise<void> {
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
}

/** The options of the Inst. Type select of line `row` (the cell is opened first). */
async function instTypes(app: App, row: number): Promise<string[]> {
  if (!(await app.page.locator(`#txt-instype-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="instype"])[1]`, { note: `Inst. Type of line ${row + 1}` });
    await app.sleep(1);
  }
  const got = await app.page.locator(`#txt-instype-${row}`).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()));
  await app.note(`Inst. Type options of line ${row + 1}: ${got.join(', ')}`);
  return got;
}

const listRow = (ledger: string) => `(//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]])[1]`;

test('Instrument types Cheque, D.D., RTGS, NEFT, IMPS and N/A are offered for bank lines',
  { tag: ['@TC_CACC_120', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_120', createsData: true });
  const bank = os.freshName('QA_Bank_CACC_120');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, bank, 'Bank', 'Bank Accounts');
  });

  await test.step('2. Open Accounting Trans. > Contra and press F2 (Create)', async () => {
    await app.goto(CONTRA, { note: 'Accounting Trans. > Contra' });
    await app.waitText('Contra');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step(`3. Row 1: Cr./Dr. = Cr, Account ${bank}, Enter`, async () => {
    await lineAccount(app, 0, 'Cr', bank);
  });

  await test.step('4. Open the Inst. Type list on that row and read every option', async () => {
    const got = await instTypes(app, 0);
    for (const t of TYPES) expect(got, `the Inst. Type list contains ${t}`).toContain(t);
  });

  await test.step('5. Pick NEFT, leave Inst. No. empty, Amount 100, Enter', async () => {
    await app.select('#txt-instype-0', 'NEFT', { note: 'Inst. Type NEFT' });
    await app.sleep(1);
    await lineAmount(app, 0, 'Cr', 100);
  });

  await test.step('6. Row 2: Dr, Account Cash, Debit 100, Enter', async () => {
    await lineAccount(app, 1, 'Dr', CASH);
    await lineAmount(app, 1, 'Dr', 100);
  });

  await test.step('7. Press F10 / End to save', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    expect(said, 'the contra with NEFT saves without a cheque number').toMatch(/Saved Successfully/i);
    await os.home(app);
    await app.goto(CONTRA);
    await app.waitText('Contra');
    await app.sleep(3);
    const row = app.page.locator(`xpath=${listRow(bank)}`);
    expect(await row.count(), 'the contra is listed').toBe(1);
    expect((await row.innerText()).replace(/\s+/g, ' '), 'it is listed with Inst. Type NEFT').toMatch(/NEFT/);
  });

  await test.step(`8. Open Accounting Trans. > Payment > Create with Payment Mode ${bank} and read its Inst. Type list too; Esc without saving`, async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Payment Voucher');
    await app.press('Space', { note: 'Payment Mode: open the list' });
    await pickLedger(app, bank);
    const got = await instTypes(app, 0);
    for (const t of TYPES) expect(got, `the Payment bank line offers ${t}`).toContain(t);
    await os.home(app);   // Esc without saving
  });

  await test.step('(clean-up) Delete the test contra', async () => {
    await app.goto(CONTRA);
    await app.waitText('Contra');
    await app.sleep(3);
    await app.click(`xpath=${listRow(bank)}//div[@col-id][normalize-space(.)="${bank}"]`, { note: `Contra of ${bank}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await os.home(app);
});
