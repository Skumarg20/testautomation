// TC_CACC_121: Single entry voucher needs a non-zero Dr total; double entry needs both totals non-zero   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Payment list, #txt-ledgerLinkID-0, #txt-drAmount-0, the Single / Double Entry radios).
// Company: QA GST Billing General (the YAML's company; the sheet says QA Billing General, the voucher screens are the same).
// Control Room 'Is double entry required' (select#ddl3455) is set to Yes; the fixture puts it back after the test.
// Test data the script makes itself: a NEW expense ledger per run (QA_Exp_CACC_121_<time>, Indirect Expenses) in place
// of the shared QA_Exp_Txn: a ledger with no entries, so "no ledger balance changes" is its balance staying 0.
// QUESTION: the warning texts are not documented (sheet: UNVERIFIED); the checks are: a message, nothing saved, form open.
// Destructive: changes a Control Room setting (put back) and creates a ledger; no voucher is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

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

async function newPayment(app: App, mode: 'Single Entry' | 'Double Entry'): Promise<void> {
  await os.home(app);
  await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.waitText('Payment Voucher');
  await app.clickText(mode, { exact: true, note: `Choose ${mode}` });
  await app.sleep(2);
}

/** F10 on the voucher: what the app said; the voucher must stay unsaved and the form open. */
async function refusedSave(app: App, what: string): Promise<void> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
  await app.sleep(1);
  const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  await app.note(`${what}: ${said || '(no message)'}`);
  await app.screenshot(`TC_CACC_121_${what.replace(/\W+/g, '_')}`);
  expect(said, `${what} is not saved`).not.toMatch(/Saved Successfully/i);
  expect(said.length, `${what} is refused with a warning`).toBeGreaterThan(0);
  await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, note: 'OK on the warning' });
  expect(await app.page.locator('#txt-ledgerLinkID-0, [row-index="0"] [col-id="ledgerLinkID"]').count(), 'the form stays open').toBeGreaterThan(0);
}

test('Single entry voucher needs a non-zero Dr total; double entry needs both totals non-zero',
  { tag: ['@TC_CACC_121', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_121', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_121');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step('2. Set Control Room > Is double entry required = Yes and save (F10)', async () => {
    await app.setSetting('Is double entry required = Yes');
  });

  await test.step('3. Open Accounting Trans. > Payment > Create; choose Single Entry', async () => {
    await newPayment(app, 'Single Entry');
  });

  await test.step(`4. Payment Mode Cash, Account ${ledger}, Amount 0, Enter`, async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account (the default)' });
    await app.sleep(1.5);
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, ledger);
    await digits(app, '#txt-drAmount-0', 0);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 0' });
    await app.sleep(1.5);
  });

  await test.step('5. Press F10 / End and read the message', async () => {
    await refusedSave(app, 'Single entry with Dr total 0');
  });

  await test.step('6. Press Esc; open Payment > Create again and choose Double Entry', async () => {
    await newPayment(app, 'Double Entry');
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step(`7. Row 1: Dr ${ledger}, Debit 100, Enter; leave the Cr side empty (Cr total 0)`, async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]', { note: 'Cr/Dr of line 1' });
    await app.press('D', { note: 'Dr' });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, ledger);
    if (!(await app.page.locator('#txt-drAmount-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Debit of line 1' });
      await app.sleep(1);
    }
    await digits(app, '#txt-drAmount-0', 100);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Debit 100' });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Line 2 left empty' });
  });

  await test.step('8. Press F10 / End and read the message', async () => {
    await refusedSave(app, 'Double entry with Dr 100 and Cr 0');
  });

  await test.step('9. Esc and look at the Payment Voucher List', async () => {
    await os.home(app);
    await app.openScreen('payment');
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]]`).count(),
      'no new voucher in the Payment Voucher List').toBe(0);
    const balance = await om.ledgerBalance(app, ledger);
    expect(os.num(balance), `no ledger balance change: ${ledger} stays 0`).toBe(0);
  });

  await os.home(app);
});
