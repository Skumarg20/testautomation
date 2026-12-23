// TC_CHEM_012: Save a customer with DL No. and DL expiry; values reload on edit   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors are kept (Alt+L 'Ledger Master', F2 'Create
// Party', #txtlegername, #ddlstation, #txtMobile, Licence Info tab, 'Modify Party'). DL boxes: heading 'DL. No.' + the input
// after it; expiry #txtDLExpiryDate (sheet ref, newmarg e2e TC-0426).
// Test data the script makes itself: ledger QA_DL_PARTY_<ddHHmmss> (the sheet allows QA_DL_PARTY_<date>), deleted at the end.
// Data note: the expiry is the sheet's literal 24/11/2027 (still ahead of today); the date is compared by its digits, so
// 24/11/2027 and 24-11-2027 are the same date.
// Setting: 'D.L. No. Required?' = Yes (ensureSetting, journaled).
// Destructive: saves one ledger (deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SEARCH = 'input[placeholder="Search here.."]';
const DL_NO = 'xpath=//label[contains(normalize-space(),"DL. No.")]/following::input[1]';
const DL_EXP = '#txtDLExpiryDate';
const DLNO_VALUE = 'QA-20B-0001';
const EXP_VALUE = '24/11/2027';
const digits = (s: string) => s.replace(/\D/g, '');
const ledgerRow = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

async function ledgerList(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

test('Save a customer with DL No. and DL expiry; values reload on edit',
  { tag: ['@TC_CHEM_012', '@p2', '@masters', '@drug-licence'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_012', createsData: true });
  const party = os.freshName('QA_DL_PARTY');
  let saved = false;

  try {
    await test.step('1. Press Alt+L and F2 (Create Party)', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting('D.L. No. Required? = Yes');
      await os.home(app);
      await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(3);
      await app.press('F2', { note: 'Create Party' });
      await app.waitText('Create Party');
      await app.sleep(2);
    });

    await test.step('2. Name: QA_DL_PARTY; Group: Sundry Debtors; Station: Others; Mobile: any 10-digit test number', async () => {
      await app.fill('#txtlegername', party, { note: `Name ${party}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
      await app.click('#ddlstation');
      await app.fill('#ddlstation', 'Oth');
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
      await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile: a 10-digit test number' });
    });

    await test.step('3. Open Licence Info; DL. No.: QA-20B-0001; Exp. Date: same day next year (24/11/2027)', async () => {
      await app.click('xpath=//a[normalize-space()="Licence Info"]', { note: 'Licence Info' });
      await app.sleep(1.5);
      await app.fill(DL_NO, DLNO_VALUE, { note: `DL. No. ${DLNO_VALUE}` });
      await app.click(DL_EXP);
      await app.press('Control+a', { target: DL_EXP });
      for (const k of EXP_VALUE) await app.press(k, { target: DL_EXP, note: `Exp. Date ${EXP_VALUE}` });
      await app.press('Tab', { target: DL_EXP });
    });

    await test.step('4. Press F10 (Save)', async () => {
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully', { note: "'Record Saved Successfully' on save" });
      saved = true;
      await app.sleep(2);
      await app.press('Escape', { optional: true, note: 'Close the cleared form' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
    });

    await test.step('5. In the Ledger list search QA_DL_PARTY and press F3 (Edit)', async () => {
      await ledgerList(app, party);
      await app.click(`xpath=${ledgerRow(party)}//div[@col-id="LedgerName"]`, { note: `Select ${party}` });
      await app.sleep(1);
      await app.press('F3', { note: 'F3 (Edit)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
    });

    await test.step('6. Open Licence Info and read DL. No. and Exp. Date', async () => {
      await app.click('xpath=//a[normalize-space()="Licence Info"]', { note: 'Licence Info' });
      await app.sleep(1.5);
      const dl = await app.readValue(DL_NO, 'dlNo');
      const exp = await app.readValue(DL_EXP, 'dlExp');
      await app.screenshot('TC_CHEM_012');
      if (!app.failed) {
        expect(dl.trim(), `on edit DL. No. = ${DLNO_VALUE}`).toBe(DLNO_VALUE);
        expect(digits(exp), `on edit Exp. Date = ${EXP_VALUE}`).toBe(digits(EXP_VALUE));
      }
    });

    await test.step('7. Press Esc', async () => {
      await app.press('Escape');
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) {
        await ledgerList(app, party);
        await app.click(`xpath=${ledgerRow(party)}//div[@col-id="LedgerName"]`, { note: `Select ${party}` });
        await app.click(`xpath=${ledgerRow(party)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${party}` });
        await app.waitText('Are you sure you want to delete');
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
