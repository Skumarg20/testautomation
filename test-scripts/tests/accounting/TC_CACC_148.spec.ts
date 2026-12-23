// TC_CACC_148: Bank charges journal / payment does not open sale invoice adjustment for the bank ledger   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used Payment Mode Cash and no journal; it is overwritten here.
// Test data the script makes itself (fresh names per run):
//   - expense ledger QA_Exp_C148_<time> under Indirect Expenses (the case's QA_Exp_BankCharges);
//   - bank ledger QA_Bank_C148_<time> under Bank Accounts with an Account No (the case's QA_Bank_1);
//   - one open credit sale bill (500) of a new Bill-By-Bill debtor, so that "some open sale bills exist".
// Data notes: company QA GST Billing General (os.COMPANY). Bank ledger save steps (Account No mandatory) from
// tests/accounting/DATA_ACC_contra_ledgers. TODO live: the single-entry Payment Mode box is an autocomplete
// ("Search here.." placeholder, backend/knowledge/accounts.yaml) and the line's Inst. Type select (#txt-instype-0,
// as tests/accounting/TC_CACC_119) were not seen live.
// Destructive: creates two ledgers, a sale bill, a payment and a journal; the vouchers and the bill are deleted at the end.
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
    // 'Account No' in Bank Detail is mandatory for this group (seen live 11-Dec-2026, DATA_ACC_contra_ledgers)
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

/** Ledger Master window of a voucher line: search and take the ledger. */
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

/** Side menu Accounting Trans. > `entry` (the list opens first). */
async function accountingList(app: App, entry: string): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click(`xpath=//a[starts-with(@id,"menu-4-") and @title="${entry}"]`, { note: `Accounting Trans. > ${entry}` });
  await app.waitText(`${entry} Voucher List`);
  await app.sleep(3);
}

/** Voucher list of `entry` -> the row with `ledger` and `amount` -> Enter -> Del Delete -> Yes. */
async function deleteVoucher(app: App, entry: string, ledger: string, amount: string): Promise<void> {
  await accountingList(app, entry);
  await app.click(`xpath=(//div[@role="row"][contains(.,"${ledger}")][contains(.,"${amount}")])[1]//div[@col-id][1]`, { note: `${entry} of ${ledger} ${amount}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
}

test('Bank charges journal / payment does not open sale invoice adjustment for the bank ledger',
  { tag: ['@TC_CACC_148', '@p2', '@accounting', '@banking'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_148', createsData: true });
  const exp = os.freshName('QA_Exp_C148');
  const bank = os.freshName('QA_Bank_C148');
  const party = os.freshName('QA_Party_C148');
  let bill = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
    await createLedger(app, bank, 'Bank', 'Bank Accounts');
    bill = await os.saleBill(app, party, 500, { create: true });   // an open sale bill in the company
  });

  await test.step('2. Open Accounting Trans. > Payment > Create, Payment Mode QA_Bank_1', async () => {
    await accountingList(app, 'Payment');
    await app.press('F2', { note: 'Create' });
    await app.waitText('Payment Voucher');
    await app.sleep(3);
    const mode = 'xpath=(//input[starts-with(@placeholder,"Search here") and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)])[1]';
    await app.fill(mode, bank, { note: `Payment Mode ${bank}` });
    await app.sleep(2);
    await app.press('Enter', { target: mode, note: `Take ${bank}` });
    await app.sleep(2);
    await app.assertValue(mode, bank, { note: `Payment Mode is ${bank}` });
  });

  await test.step('3. Account QA_Exp_BankCharges, Amount 50, Enter; Inst. Type N/A', async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, exp);
    await digits(app, '#txt-drAmount-0', 50);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 50' });
    await app.sleep(2);
    await app.select('#txt-instype-0', 'N/A', { note: 'Inst. Type N/A' });
    await app.press('Enter', { target: '#txt-instype-0', optional: true });
    await app.sleep(2);
  });

  await test.step('4. Watch whether a Bill Adjustment window opens', async () => {
    expect(await os.seen(app, 'Bill Adjustment'), 'no Bill Adjustment window for the expense ledger').toBe(false);
  });

  await test.step('5. Press F10 / End', async () => {
    await app.press('F10', { note: 'Save the payment' });
    await app.waitText('Payment Voucher Saved Successfully');
    await app.sleep(2);
    await os.home(app);
  });

  await test.step('6. Repeat with Journal: Dr QA_Exp_BankCharges 50, Cr QA_Bank_1 50, F10 / End', async () => {
    await accountingList(app, 'Journal');
    await app.press('F2', { note: 'Create' });
    await app.waitText('Journal Voucher');
    await app.sleep(2);
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today' });
    await pickLedger(app, exp);                                     // line 1 is Dr
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
    await digits(app, '#txt-drAmount-0', 50);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Dr 50' });
    await app.sleep(2);
    expect(await os.seen(app, 'Bill Adjustment'), 'no Bill Adjustment for the expense line').toBe(false);
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
    await pickLedger(app, bank);
    await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(normalize-space(.),"50.00")]', { note: 'Line 2 Cr 50.00' });
    expect(await os.seen(app, 'Bill Adjustment'), 'no Bill Adjustment (no sale invoices) for the bank line').toBe(false);
    // a bank line may ask Inst. No for a cheque: N/A as on the payment
    await app.select('#txt-instype-1', 'N/A', { optional: true, note: 'Inst. Type N/A' });
    await app.press('F10', { note: 'Save the journal' });
    await app.waitText('Format', { note: 'Saved: print window' });
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await app.sleep(2);
    await os.home(app);
  });

  // clean-up: both vouchers and the sale bill
  await deleteVoucher(app, 'Payment', exp, '50.00');
  await deleteVoucher(app, 'Journal', exp, '50.00');
  await os.deleteBill(app, bill);
  await os.home(app);
});
