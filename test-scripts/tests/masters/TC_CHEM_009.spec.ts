// TC_CHEM_009: D.L. No. Required? = No hides the drug licence fields on Create Ledger
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, settings, ledger, drug-licence, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ledger > D.L. No. Required? = No (backup and restore the Control Room)
//   - Manual steps: Master > Accounts Master > Ledger > Create
//   - KB: registry:setting:91 (isDrug used in 12 Angular files to show/hide the DL fields)
// Expected:
//   - DL No. / DL expiry fields are not displayed
// Destructive: yes
// spec-hash: 1b44c81775416111
import { test, expect } from '../../lib/fixtures';

test('D.L. No. Required? = No hides the drug licence fields on Create Ledger → in QA Pharma Distribution → set D.L. No. Required? = No → DL No. / DL expiry fields are not displayed', { tag: ['@TC_CHEM_009', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_009', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['D.L. No. Required? = No'] });
  // Precondition: D.L. No. Required? = No
  await app.ensureSetting('D.L. No. Required? = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // runner restores
  await app.setSetting('D.L. No. Required? = No');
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
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('xpath=//a[normalize-space()="Licence Info"]', { optional: true });
  await app.sleep(1.5);
  // DL No. field
  await app.assertNotVisible('#txtDLNo');
  // Exp. Date
  await app.assertNotVisible('xpath=//label[contains(normalize-space(),"Exp")]');
  await app.screenshot('TC_CHEM_009_no');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('D.L. No. Required? = Yes');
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
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('xpath=//a[normalize-space()="Licence Info"]');
  await app.sleep(1.5);
  // DL No. field
  await app.assertVisible('#txtDLNo');
  // Exp. Date
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Exp")]');
  await app.screenshot('TC_CHEM_009_yes');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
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
