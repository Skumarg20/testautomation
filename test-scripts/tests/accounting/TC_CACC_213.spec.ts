// TC_CACC_213: Online Payment (double entry) menu opens the payment in double-entry mode   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared ledgers QA_Supplier_Reg / QA_Bank_1; it is overwritten here (menu
// selectors //a[@title="Online Payment"], #lft-dropdown kept, TODO live).
// Test data the script makes itself (fresh names per run): supplier QA_Supp_C213_<time> (Sundry Creditors) and bank
// QA_Bank_C213_<time> (Bank Accounts, Account No). Nothing is saved with them.
// Setting: Control Room 'Is double entry required' (field 4071, 'Double Entry Required') = Yes during the test (QA value
// No); the fixture puts it back. The sheet: when the trade's menu has no 'Online Payment' row the case is N/A (skipped).
// Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: creates two ledgers and changes one setting (put back); no voucher is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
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
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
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

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

/** Titles of the open windows (first line of each). */
async function windowTitles(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show')]
    .filter((m) => m.getClientRects().length).map((m) => ((m as HTMLElement).innerText || '').split('\n')[0].trim()));
}

test('Online Payment (double entry) menu opens the payment in double-entry mode',
  { tag: ['@TC_CACC_213', '@p3', '@accounting', '@navigation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_213', createsData: true });
  const supplier = os.freshName('QA_Supp_C213');
  const bank = os.freshName('QA_Bank_C213');
  const toasts = os.watchToasts(app);

  await app.useCompany(os.COMPANY);
  await app.setSetting('Is double entry required = Yes', { note: "Precondition: 'Double Entry Required' = Yes" });
  await createLedger(app, supplier, 'Sundry Cred', 'Sundry Creditors');
  await createLedger(app, bank, 'Bank', 'Bank Accounts');

  await test.step("1. Open the Accounting Trans. menu and look for 'Online Payment'.", async () => {
    await os.home(app);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
    await app.sleep(2);
    const has = await app.page.locator('xpath=//a[@title="Online Payment"]').count();
    await app.screenshot('TC_CACC_213_menu');
    test.skip(!has, "N/A: this trade's Accounting Trans. menu has no 'Online Payment' row (sheet precondition)");
  });

  await test.step('2. Click Online Payment > Create.', async () => {
    await app.click('xpath=(//a[@title="Online Payment"])[1]', { note: 'Accounting Trans. > Online Payment' });
    await app.sleep(3);
    await app.press('F2', { ifText: 'Voucher List', note: 'Create (if a list opened)' });
    await app.waitText('Payment Voucher');
    await app.sleep(2);
  });

  await test.step("3. Look at the header: Date and 'Voucher No.' shown, grid with a Cr/Dr column.", async () => {
    expect(app.page.url(), 'the menu opens Payment as type 52 (double entry)').toMatch(/payment\/52/);
    await app.assertVisible('[formcontrolname="voucherNo"]', { note: 'Voucher No.' });
    await app.assertVisible('input[id^="txtEntryDate"]', { note: 'Date' });
    await app.assertVisible('xpath=(//div[@col-id="creditOrDebit"])[1]', { note: 'Cr/Dr column' });
  });

  await test.step('4. Line 1: Dr QA_Supplier_Reg 500; Line 2: Cr QA_Bank_1 500; leave the last cell.', async () => {
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]', { note: 'Line 1: Account' });
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, supplier);
    await digits(app, '#txt-drAmount-0', 500);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Dr 500' });
    await app.sleep(2);
    // a new supplier has no bill: a Bill Adjustment window (if any) is closed without a choice, nothing is saved anyway
    await app.press('Escape', { optional: true, ifText: 'Bill Adjustment', note: 'Close the Bill Adjustment window' });
    await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]', { note: 'Line 2: Account' });
    await app.press('Space', { target: '#txt-ledgerLinkID-1', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, bank);
    await app.click('xpath=(//div[@row-index="1"]//div[@col-id="crAmount"])[1]', { optional: true, note: 'Cr of line 2' });
    await digits(app, '#txt-crAmount-1', 500);
    await app.press('Enter', { target: '#txt-crAmount-1', note: 'Cr 500 (balanced); leave the last cell' });
    await app.sleep(3);
  });

  await test.step('5. Look whether the bank-payment popup opens.', async () => {
    const titles = await windowTitles(app);
    await app.note(`Windows after the balanced last cell: ${JSON.stringify(titles)}`);
    await app.screenshot('TC_CACC_213_popup');
    const bankPopup = titles.filter((t) => !/Bill Adjustment|Ledger Master|Are you sure/i.test(t));
    expect(bankPopup.length, 'on a balanced last cell the online bank-payment popup opens (not only the narration)').toBeGreaterThan(0);
  });

  await test.step('6. Press Esc to cancel.', async () => {
    await os.home(app);
    expect(await toasts(), 'nothing is saved when cancelled').not.toMatch(/Saved Successfully/i);
  });
});
