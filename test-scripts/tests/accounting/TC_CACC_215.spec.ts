// TC_CACC_215: Manually typed duplicate voucher number is caught by the duplicate check   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) reused whatever number the app offered and the ledger 'Freight - Inward'; it is
// overwritten here.
// Test data the script makes itself (fresh per run): expense ledger QA_Exp_C215_<time> (Indirect Expenses; the case's
// QA_Exp_BankCharges) and the precondition journal numbered JVQA<ddHHmmss> (the sheet's JV-QA-001, made unique per run so
// an older run's journal never counts): Dr the expense 100, Cr Cash Account 100.
// Data notes: company QA GST Billing General (os.COMPANY); the cash ledger is 'Cash Account' (seen live 11-Dec-2026).
// The sheet leaves open which behaviour is right (warning vs silent re-number): both pass, the one seen is recorded as an
// annotation; what must never happen is a second journal with the same number.
// Destructive: creates a ledger and up to two journals; they are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const VNO = '[formcontrolname="voucherNo"]';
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

async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

async function newJournal(app: App): Promise<void> {
  await journalList(app);
  await app.press('F2', { note: 'Create' });
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
}

/** Line 1 Dr `exp` `amount`, line 2 Cr Cash Account (balancing amount filled by the app). */
async function lines(app: App, exp: string, amount: number): Promise<void> {
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await pickLedger(app, exp);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', amount, { insideModal: true });
  await app.assertValue('#txt-drAmount-0', String(amount));
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
  await pickLedger(app, CASH);
  await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"${amount}.00")]`, { note: `Cr ${CASH} ${amount}.00` });
}

/** The Voucher No. column text of the journal of `exp` for `amount` in the open list ('' when it is not listed). */
async function listedNo(app: App, exp: string, amount: number): Promise<string | null> {
  const row = app.page.locator(`xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"${amount}.00")])[1]`);
  if (!(await row.count())) return null;
  return (await row.locator('xpath=.//div[@col-id="voucherNo"]').first().innerText().catch(() => '')).trim();
}

async function deleteJournal(app: App, exp: string, amount: number): Promise<void> {
  await journalList(app);
  if ((await listedNo(app, exp, amount)) === null) return;
  await app.click(`xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"${amount}.00")])[1]//div[@col-id][1]`, { note: `Journal ${amount}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
}

test('Manually typed duplicate voucher number is caught by the duplicate check',
  { tag: ['@TC_CACC_215', '@p1', '@accounting', '@numbering'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_215', createsData: true });
  const exp = os.freshName('QA_Exp_C215');
  const dup = os.freshName('JVQA').replace('_', '');   // JVQA<ddHHmmss>: 12 characters (Voucher No. keeps 16)
  let said = '';
  let warned = '';

  await app.useCompany(os.COMPANY);
  // precondition: a saved QA_ journal numbered `dup` (Dr the expense 100, Cr Cash 100)
  await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  await newJournal(app);
  await app.press('Control+A', { target: VNO });
  await app.fill(VNO, dup, { note: `Voucher No. ${dup}` });
  await lines(app, exp, 100);
  await app.press('F10', { note: 'Save the first journal' });
  await app.waitText('Format', { note: 'Saved: print window' });
  await app.click('role=button:Close', { insideModal: true, optional: true });
  await app.sleep(2);
  await journalList(app);
  expect(await listedNo(app, exp, 100), `the precondition journal is saved as ${dup}`).toBe(dup);

  await test.step('1. Open Accounting Trans. > Journal > Create.', async () => {
    await newJournal(app);
  });

  await test.step("2. In 'Voucher No.' type JV-QA-001.", async () => {
    await app.press('Control+A', { target: VNO });
    await app.fill(VNO, dup, { note: `The number already used: ${dup}` });
  });

  await test.step('3. Leave the box (Tab) and watch for a duplicate warning.', async () => {
    const toasts = os.watchToasts(app);
    await app.press('Tab', { target: VNO });
    await app.sleep(2.5);
    const win = await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
    warned = `${await toasts()} ${win.filter((t) => !/Ledger Master/.test(t)).join(' ')}`.replace(/\s+/g, ' ').trim();
    await app.note(`After Tab on the duplicate number: ${warned || '(no warning)'}`);
    await app.screenshot('TC_CACC_215_dup_warning');
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, unlessText: 'Ledger Master', note: 'OK the warning (if any)' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step('4. Line 1: Dr QA_Exp_BankCharges 200; Line 2: Cr Cash 200.', async () => {
    await lines(app, exp, 200);
  });

  await test.step('5-6. Press F10 / End to Save; note any message and the number the voucher is saved with.', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save' });
    await app.sleep(5);
    said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`.replace(/\s+/g, ' ').trim();
    await app.note(`Save of the duplicate: ${said}`);
    await app.screenshot('TC_CACC_215_save');
    await os.home(app);
    await journalList(app);
    const second = await listedNo(app, exp, 200);
    if (second === null) {
      test.info().annotations.push({ type: 'behaviour', description: `duplicate warning, not saved: ${warned} ${said}`.trim() });
      expect(`${warned} ${said}`, 'not saved: the app said why (duplicate / already exists)').toMatch(/already|exist|duplicate/i);
    } else {
      test.info().annotations.push({ type: 'behaviour', description: `saved with number ${second} (${warned ? 'after a warning' : 'silent re-number'})` });
      expect(second, `the saved journal is not saved as ${dup}: it gets the next free number`).not.toBe(dup);
    }
  });

  await test.step('7. Open Report > Day Book for today and look at the journal numbers.', async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default');   // Report > Accounts Report > Day Book (backend/knowledge/gst_reports.yaml)
    await app.sleep(5);
    // QUESTION: Day Book column ids are not recorded; rows are matched by a cell showing exactly the number
    const n = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space(.)="${dup}"]]`).count();
    await app.screenshot('TC_CACC_215_daybook');
    expect(n, `Day Book never shows two journals numbered ${dup}`).toBeLessThanOrEqual(1);
    await journalList(app);
    const inList = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="voucherNo"][normalize-space(.)="${dup}"]]`).count();
    expect(inList, `the Journal list has one journal numbered ${dup}`).toBe(1);
  });

  // clean-up: both journals
  await deleteJournal(app, exp, 200);
  await deleteJournal(app, exp, 100);
  await os.home(app);
});
