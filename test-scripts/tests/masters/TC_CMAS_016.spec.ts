// TC_CMAS_016: Parent Ledger Required = Yes shows a Parent Ledger field on Create Ledger
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Parent Ledger Required = Yes, then No
//   - KB: settings crawl (setting exists in chemist and pharma); jira:MBC-16210, jira:MBC-16482 (Done)
//   - Answered from KB: jira:MBC-16482 / MBC-16210 (Done) - the Parent Ledger option in the ledger is shown only when the Control Room setting is on and hidden when it is off. (Whether it is mandatory is not stated.)
// Expected:
//   - The parent ledger field appears with Yes and is hidden with No
// Destructive: yes
// spec-hash: 096893795d2669f1
import { test, expect } from '../../lib/fixtures';

test('Parent Ledger Required = Yes shows a Parent Ledger field on Create Ledger → in QA Billing General → set Parent Ledger Required = Yes → The parent ledger field appears with Yes and is hidden with No', { tag: ['@TC_CMAS_016', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_016', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Parent Ledger Required = Yes'] });
  // Precondition: Parent Ledger Required = Yes
  await app.ensureSetting('Parent Ledger Required = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('Parent Ledger Required = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  // Parent Ledger field shown
  await app.assertText('Parent Ledger');
  await app.screenshot('TC_CMAS_016_yes');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('Parent Ledger Required = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Hidden with No
  await app.assertNoText('Parent Ledger');
  await app.screenshot('TC_CMAS_016_no');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
