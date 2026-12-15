// TC_CMAS_015: Station Required? = No hides Station on the ledger form
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Station Required? = No, then = Yes
//   - KB: settings crawl (Station Required? = Yes); ledger-flow.md#i (fields and validators decided by formShowType from Control Room)
// Expected:
//   - With No the Station field is absent and a party saves without it; with Yes the field is shown (library case covers it being required)
// Destructive: yes
// spec-hash: a69b9a336f48d764
import { test, expect } from '../../lib/fixtures';

test('Station Required? = No hides Station on the ledger form → in QA Billing General → set Station Required? = No → save → With No the Station field is absent and a party saves without it; wit…', { tag: ['@TC_CMAS_015', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_015', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Station Required? = No', 'then = Yes'] });
  // Precondition: Station Required? = No
  await app.ensureSetting('Station Required? = No', { optionalEnv: true });
  // Precondition: then = Yes
  await app.ensureSetting('then = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Setting = No
  await app.setSetting('Station Required? = No');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // No: no Station field
  await app.assertNotVisible('#ddlstation');
  await app.fill('#txtlegername', 'QA_NoSt015_{now}');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Setting = Yes
  await app.setSetting('Station Required? = Yes');
  // Fresh load (case: log in again)
  await app.reload();
  await app.sleep(5);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Yes: Station drop-down shown
  await app.assertVisible('#ddlstation');
  await app.screenshot('TC_CMAS_015');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
