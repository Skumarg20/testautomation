// TC_CHEM_008: D.L. No. Required? = Yes shows the Licence Info tab with DL No. on Create Ledger
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, settings, ledger, drug-licence, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ledger > D.L. No. Required? (CR 91, key isDrug) = Yes
//   - Manual steps: Master > Accounts Master > Ledger > Create, group Sundry Debtors
//   - KB: registry:setting:91; ContRoomSettingLedger form field isDrug; registry:setting:85 (DL Heading 'DL. No.')
//   - Crawl: Ledger/CREATE tabs ['Licence Info', 'Contact Info', 'Bank Details', 'Loyalty Details', 'Others']
//   - KB: careportal:296626 (Create Ledger > Settings icon > 'D.L. No. Required ?'); careportal:307923 (Ledger F3 > Licence Info > 'Drug Lic. No.', 'Exp. Date' > Update)
// Expected:
//   - Licence Info tab is shown with a field headed 'DL. No.' and a DL expiry date
// Destructive: yes
// spec-hash: edcbc3c211ec66d9
import { test, expect } from '../../lib/fixtures';

test('D.L. No. Required? = Yes shows the Licence Info tab with DL No. on Create Ledger → in QA Pharma Distribution → Licence Info tab is shown with a field headed \'DL. No.\' and a DL expi…', { tag: ['@TC_CHEM_008', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_008', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['key isDrug) = Yes'] });
  // Precondition: key isDrug) = Yes
  await app.ensureSetting('key isDrug) = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertSetting('D.L. No. Required? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Licence Info
  await app.assertVisible('xpath=//a[normalize-space()="Licence Info"]');
  // Contact Info
  await app.assertVisible('xpath=//a[normalize-space()="Contact Info"]');
  // Bank Details
  await app.assertVisible('xpath=//a[normalize-space()="Bank Details"]');
  // Loyalty Details
  await app.assertVisible('xpath=//a[normalize-space()="Loyalty Details"]');
  // Others
  await app.assertVisible('xpath=//a[normalize-space()="Others"]');
  await app.click('xpath=//a[normalize-space()="Licence Info"]');
  await app.sleep(1.5);
  // DL. No.
  await app.assertVisible('#txtDLNo');
  // Exp. Date
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Exp")]');
  await app.screenshot('TC_CHEM_008');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // nothing saved, back on the list
  await app.assertVisible('input[placeholder="Search here.."]');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
