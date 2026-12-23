// TC_CMAS_068: Category Master = No hides the Category field on Create Item
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Category Master = No, then Yes (Create Item > Settings icon or Control Room)
//   - KB: careportal:296649; control-room-registry.md part-2 (6 Category Master)
// Expected:
//   - No: no Category field; Yes: Category field shown with its Control Room caption
// Destructive: yes
// spec-hash: ad8279358b18ce55
import { test, expect } from '../../lib/fixtures';

test('Category Master = No hides the Category field on Create Item → in QA GST Billing General → set Category Master = No → No: no Category field; Yes: Category field shown with its Control Roo…', { tag: ['@TC_CMAS_068', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_068', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Category Master = No'] });
  // Precondition: Category Master = No
  await app.ensureSetting('Category Master = No', { optionalEnv: true });
  await app.setSetting('Category Master = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // No: no Category field
  await app.assertNotVisible('#category');
  await app.screenshot('TC_CMAS_068_no');
  await app.cleanup(async () => {
    // Esc Close the form without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.setSetting('Category Master = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Yes: Category field shown
  await app.assertVisible('#category');
  // Caption shown
  await app.assertVisible('xpath=//label[contains(normalize-space(.),"Category")]');
  await app.screenshot('TC_CMAS_068_yes');
  await app.cleanup(async () => {
    // Esc Close the form without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
