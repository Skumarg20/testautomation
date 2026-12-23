// TC_CACC_222: Esc on a voucher line resets only that line   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the ledger 'Freight - Inward' and picked Cash before Esc; it is overwritten here.
// Test data the script makes itself: expense ledger QA_Exp_C222_<time> (Indirect Expenses; the case's QA_Exp_BankCharges).
// Data notes: company QA GST Billing General (os.COMPANY); the cash ledger is 'Cash Account' (seen live 11-Dec-2026).
// The journal fills the balancing amount on line 2 by itself (as TC_CACC_216's recording): the sheet's "do not enter the
// amount" means nothing is typed there.
// Destructive: creates one ledger; the journal is not saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CASH = 'Cash Account';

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
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Text of a cell of the journal grid. */
async function cell(app: App, row: number, col: string): Promise<string> {
  return ((await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText().catch(() => '')) || '').trim();
}

test('Esc on a voucher line resets only that line',
  { tag: ['@TC_CACC_222', '@p3', '@accounting', '@keyboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_222', createsData: true });
  const exp = os.freshName('QA_Exp_C222');
  const toasts = os.watchToasts(app);

  await app.useCompany(os.COMPANY);
  await createLedger(app, exp, 'Indirect', 'Indirect Expenses');

  await test.step('1. Open Accounting Trans. > Journal > Create.', async () => {
    await os.home(app);
    await app.openScreen('journal');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Journal Voucher');
    await app.sleep(2);
  });

  await test.step('2. Line 1: Dr QA_Exp_BankCharges, Amount 300, Enter.', async () => {
    await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date today' });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
    await pickLedger(app, exp);
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
    await app.press('Control+a', { target: '#txt-drAmount-0' });
    await app.fill('#txt-drAmount-0', '300', { insideModal: true });
    await app.assertValue('#txt-drAmount-0', '300');
    await app.press('Enter', { target: '#txt-drAmount-0' });
    await app.sleep(1.5);
  });

  await test.step('3. Line 2: choose Cr and Cash but do not enter the amount.', async () => {
    await app.select('#drp-creditOrDebit-1', 'Cr', { optional: true, note: 'Line 2 Cr' });
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 account' });
    await pickLedger(app, CASH);
    expect(await cell(app, 1, 'ledgerLinkID'), 'line 2 is Cash').toContain(CASH);
  });

  await test.step('4. Press Esc once while on line 2.', async () => {
    await app.press('Escape', { note: 'Esc once on line 2' });
    await app.sleep(2);
  });

  await test.step('5. Look at both lines and the footer totals.', async () => {
    await app.screenshot('TC_CACC_222');
    expect(await cell(app, 1, 'ledgerLinkID'), 'line 2 account is reset').not.toContain(CASH);
    expect(os.num(await cell(app, 1, 'crAmount')) + os.num(await cell(app, 1, 'drAmount')), 'line 2 amount is reset').toBe(0);
    expect(await cell(app, 0, 'ledgerLinkID'), 'line 1 stays: the expense ledger').toContain(exp);
    expect(os.num(await cell(app, 0, 'drAmount')), 'line 1 stays: Dr 300').toBe(300);
    expect(await os.seen(app, 'Journal Voucher List'), 'one Esc does not close the voucher').toBe(false);
    await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'The journal stays open' });
    await os.home(app);
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
  });
});
