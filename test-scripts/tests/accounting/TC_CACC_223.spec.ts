// TC_CACC_223: Changing Dr/Cr on a journal line fills the balancing amount   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) put Cash Account on line 1 and QA_Party_Debtor on line 2 (the sheet: expense Dr, Cash Cr);
// it is overwritten here (select #drp-creditOrDebit-<n> kept, TODO live).
// Test data the script makes itself: expense ledger QA_Exp_C223_<time> (Indirect Expenses; the case's QA_Exp_BankCharges).
// Data notes: company QA GST Billing General (os.COMPANY); the cash ledger is 'Cash Account' (seen live 11-Dec-2026).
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

/** Amount shown in a grid cell (its editor's value while it is edited). */
async function amount(app: App, row: number, col: 'drAmount' | 'crAmount'): Promise<number> {
  const box = app.page.locator(`#txt-${col}-${row}:visible`);
  if (await box.count()) return os.num(await box.first().inputValue().catch(() => ''));
  return os.num(await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText().catch(() => ''));
}

test('Changing Dr/Cr on a journal line fills the balancing amount',
  { tag: ['@TC_CACC_223', '@p3', '@accounting', '@calculation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_223', createsData: true });
  const exp = os.freshName('QA_Exp_C223');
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

  await test.step('2. Line 1: Dr QA_Exp_BankCharges, Amount 250, Enter.', async () => {
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
    await pickLedger(app, exp);
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
    await app.press('Control+a', { target: '#txt-drAmount-0' });
    await app.fill('#txt-drAmount-0', '250', { insideModal: true });
    await app.press('Enter', { target: '#txt-drAmount-0' });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list of line 2 to set its Cr/Dr first' });
  });

  await test.step('3. Line 2: change Dr to Cr.', async () => {
    await app.select('#drp-creditOrDebit-1', 'Cr', { note: 'Line 2 Cr./Dr. = Cr' });
    await app.sleep(1.5);
  });

  await test.step('4. Look at the amount pre-filled on line 2.', async () => {
    expect(await amount(app, 1, 'crAmount'), 'line 2 amount is pre-filled with 250').toBe(250);
  });

  await test.step('5. Select Cash as the account and finish the line.', async () => {
    await app.click('xpath=(//div[@row-index="1"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Line 2 account' });
    await app.press('Space', { target: '#txt-ledgerLinkID-1', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, CASH);
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Finish the line (amount kept)' });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list of line 3' });
  });

  await test.step('6. Look at the footer totals; press Esc to cancel.', async () => {
    await app.screenshot('TC_CACC_223');
    const dr = (await amount(app, 0, 'drAmount')) + (await amount(app, 1, 'drAmount'));
    const cr = (await amount(app, 0, 'crAmount')) + (await amount(app, 1, 'crAmount'));
    expect(dr, 'Dr total = 250').toBe(250);
    expect(cr, 'Cr total = 250').toBe(250);
    // QUESTION: the footer totals' element is not recorded; the Dr / Cr totals are summed from the lines above until the
    // footer's selector is known (screenshot TC_CACC_223 shows the footer)
    await os.home(app);
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
  });
});
