// TC_CMAS_072: Manufacturer Required = Yes shows MFR Name on the item
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > search Manufacturer > Manufacturer Required = Yes, then No
//   - KB: careportal:296714, careportal:296541 (MFR Name in Other Info)
// Expected:
//   - Yes: MFR Name field and Master > Inventory Master > Manufacturer shown; No: hidden
// Destructive: yes
// spec-hash: 2ab61d5c3eddd079
import { test, expect } from '../../lib/fixtures';

test('Manufacturer Required = Yes shows MFR Name on the item → in QA Billing General → set Manufacturer Required = Yes → Yes: MFR Name field and Master > Inventory Master > Manufacturer show…', { tag: ['@TC_CMAS_072', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_072', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Manufacturer Required = Yes'] });
  // Precondition: Manufacturer Required = Yes
  await app.ensureSetting('Manufacturer Required = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Manufacturer Required = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.clickText('Advance Info', { exact: false });
  await app.sleep(1);
  await app.clickText('Other Info', { optional: true, exact: false });
  await app.sleep(1);
  // MFR Name shown
  await app.assertText('MFR Name');
  await app.screenshot('TC_CMAS_072_yes');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
  await app.setSetting('Manufacturer Required = No');
  await app.reload();
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.clickText('Advance Info', { exact: false });
  await app.sleep(1);
  await app.clickText('Other Info', { optional: true, exact: false });
  await app.sleep(1);
  // MFR Name hidden
  await app.assertNoText('MFR Name');
  await app.screenshot('TC_CMAS_072_no');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.setSetting('Manufacturer Required = No');
  });
});
