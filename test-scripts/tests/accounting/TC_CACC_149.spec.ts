// TC_CACC_149: Contra bank to cash withdrawal Cr bank Dr cash with instrument type   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Test data the script makes itself: a NEW bank ledger QA_Bank_C149_<time> (Bank Accounts, Account No; the case's QA_Bank_1).
// Data notes: company QA GST Billing General (os.COMPANY). The cash ledger of this company is 'Cash Account' (the sheet's
// default 'Cash'; seen live 11-Dec-2026 in DATA_ACC_contra_ledgers). Contra steps (Enter on the date stops on Cr./Dr. of
// line 1, Cr; Inst. No #txt-insno-<n>, 6+ characters; 'create cheque book?' No) come from the live-seen TC_ACC_022/001.
// Balances are read in the Ledger Master list (Alt+L, column '0', lib/outstandingMoreSteps.ledgerBalance).
// Destructive: creates a bank ledger and a contra voucher; the contra is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';

/** Masters > Ledger (Alt+L) > F2: a new Bank Accounts ledger (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createBank(app: App, name: string): Promise<void> {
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
  await app.fill('#drpAccountGroup', 'Bank');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Bank Accounts"]', { note: 'Group Bank Accounts' });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Bank Accounts');
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
    ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
  await app.fill(acc, '1234567890', { note: 'Account No (mandatory for Bank Accounts)' });
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

/** '1,000.00 Dr' -> 1000, '400.00 Cr' -> -400, '' -> 0 */
const signed = (s: string): number => (/Cr/i.test(s) ? -1 : 1) * os.num(s);

async function contraList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]', { note: 'Accounting Trans. > Contra' });
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
}

test('Contra bank to cash withdrawal Cr bank Dr cash with instrument type',
  { tag: ['@TC_CACC_149', '@p2', '@accounting', '@banking'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_149', createsData: true });
  const bank = os.freshName('QA_Bank_C149');
  const remarkSel = 'textarea#remark';
  let bankBefore = 0;
  let cashBefore = 0;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await createBank(app, bank);
    // precondition: note both balances before the test
    bankBefore = signed(await om.ledgerBalance(app, bank));
    cashBefore = signed(await om.ledgerBalance(app, CASH));
    await app.note(`Before: ${bank} ${bankBefore}, ${CASH} ${cashBefore}`);
  });

  await test.step('2-3. Open Accounting Trans. > Contra and click Create; Date: today', async () => {
    await contraList(app);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Contra Voucher');
    await app.sleep(2);
    await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date today' });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  });

  await test.step('4. Row 1: Cr, Account QA_Bank_1, Enter', async () => {
    // Contra: Enter on the date stops on the Cr./Dr. box of line 1 (Cr); one more Enter opens the account list (TC_ACC_022)
    await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
    await app.press('Enter', { unlessText: 'Ledger Master', note: 'Cr./Dr. of line 1 stays Cr' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', bank, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${bank}"]`, { insideModal: true, note: `Line 1: ${bank}` });
    await app.press('Enter');
    await app.sleep(2);
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="${bank}"]`);
  });

  await test.step('5. Inst. Type Cheque, Inst. No. 123456 (answer No to create cheque book)', async () => {
    await app.select('#txt-instype-0', 'Cheque', { optional: true, note: 'Inst. Type Cheque (default on a bank line)' });
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="insno"])[1]', { optional: true });
    await app.fill('#txt-insno-0', '123456', { note: 'Inst. No. 123456' });
    await app.press('Enter', { target: '#txt-insno-0' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'Create cheque book? No' });
  });

  await test.step('6. Amount 400, Enter', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { note: 'Cr amount of line 1' });
    await app.press('Control+a', { target: '#txt-crAmount-0' });
    await app.fill('#txt-crAmount-0', '400', { insideModal: true });
    await app.assertValue('#txt-crAmount-0', '400');
    await app.press('Enter', { target: '#txt-crAmount-0' });
    await app.sleep(1.5);
  });

  await test.step('7. Row 2: Dr, Account Cash, 400, Enter', async () => {
    await app.press('Enter', { unlessText: 'Ledger Master', optional: true, note: 'Line 2 (Dr)' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', CASH, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${CASH}"]`, { insideModal: true, note: `Line 2: ${CASH}` });
    await app.press('Enter');
    await app.sleep(2);
    await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(.,"400.00")]', { note: 'Line 2 Dr 400.00' });
  });

  await test.step("8. Narration (cheque no. is filled automatically): add 'QA withdrawal'", async () => {
    const auto = await app.readValue(remarkSel, 'narration', { note: 'Narration filled by the app' });
    expect(auto, 'the narration takes the cheque no. automatically').toContain('123456');
    await app.fill(remarkSel, `${auto} QA withdrawal`.trim(), { note: "Narration + ' QA withdrawal'" });
  });

  await test.step('9. Press F10 / End', async () => {
    await app.press('F10', { note: 'Save the contra' });
    await app.waitText('Format', { note: 'Contra saves: print window' });
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await app.sleep(2);
    await os.home(app);
    // expected: QA_Bank_1 decreases by 400 and Cash increases by 400
    const bankAfter = signed(await om.ledgerBalance(app, bank));
    const cashAfter = signed(await om.ledgerBalance(app, CASH));
    await app.note(`After: ${bank} ${bankAfter}, ${CASH} ${cashAfter}`);
    expect(bankAfter, `${bank} decreases by 400`).toBeCloseTo(bankBefore - 400, 2);
    expect(cashAfter, `${CASH} increases by 400`).toBeCloseTo(cashBefore + 400, 2);
  });

  await test.step('10. Open Report > Books of Account > Contra (Contra Book)', async () => {
    // QUESTION: the Contra Book route is /report/booksofaccount/:type (backend/knowledge/accounts.yaml) but the :type value
    // and its column ids are not known; the saved voucher is checked in the Contra Voucher List (Date, Particular, 400) until
    // the Contra Book is recorded once.
    await contraList(app);
    const row = app.page.locator(`xpath=(//div[@role="row"][contains(.,"${bank}") or contains(.,"${CASH}")][contains(.,"400.00")])[1]`);
    expect(await row.count(), 'the contra of 400 is listed').toBeGreaterThan(0);
    await app.screenshot('TC_CACC_149_contra_list');
  });

  // clean-up: delete the contra (the bank ledger stays, it is this run's own). Only the row naming this run's bank is
  // taken, never another contra of 400. TODO live: if the list shows only the Dr ledger, open it by the date + amount.
  await app.click(`xpath=(//div[@role="row"][contains(.,"${bank}")][contains(.,"400.00")])[1]//div[@col-id][1]`, { note: 'The contra of 400' });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
});
