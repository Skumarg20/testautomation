// TC_CACC_138: Double entry voucher with an empty date shows 'Date is mandatory'   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Journal list -> F2, date box input[id^="txtEntryDate"] cleared with Control+a / Backspace).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW expense ledger (QA_Exp_CACC_138_<time>, Indirect Expenses) for QA_Exp_Txn, so
// "no new row in the Journal list" is: no row of that ledger; Cr side is the company's 'Cash Account' (the sheet's 'Cash').
// Destructive: creates a ledger; no journal is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';
const DATE = 'input[id^="txtEntryDate"]';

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

async function journalLine(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
}

test("Double entry voucher with an empty date shows 'Date is mandatory'",
  { tag: ['@TC_CACC_138', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_138', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_138');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step('2. Open Accounting Trans. > Journal > Create', async () => {
    await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Journal Voucher');
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step('3. Clear the Date field completely', async () => {
    await app.click(DATE, { note: 'Date' });
    await app.press('Control+a', { target: DATE });
    await app.press('Backspace', { target: DATE, note: 'Clear the date' });
    await app.sleep(1);
    expect(await app.page.locator(DATE).first().inputValue(), 'the Date field is empty').toBe('');
  });

  await test.step(`4. Row 1: Dr ${ledger} 10; Row 2: Cr Cash 10`, async () => {
    await journalLine(app, 0, 'Dr', ledger, 10);
    await journalLine(app, 1, 'Cr', CASH, 10);
  });

  await test.step('5. Press F10 / End', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 12 && !(await toasts()); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`Save with an empty date: ${said}`);
    expect(said, "message 'Date is mandatory'").toMatch(/Date is mandatory/i);
    expect(said, 'the voucher is not saved').not.toMatch(/Saved Successfully/i);
    await os.home(app);
    await app.openScreen('journal');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]]`).count(), 'no new row in the Journal list').toBe(0);
  });

  await os.home(app);
});
