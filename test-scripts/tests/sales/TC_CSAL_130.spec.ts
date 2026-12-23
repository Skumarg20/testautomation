// TC_CSAL_130: Save As Draft button hidden when Sale Bill Draft Required = No
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, draft, passed
// Preconditions:
//   - Settings: Sale Bill Draft Required (CR 4438) = No
//   - KB: registry 4438 (default T); jira:MBC-3734 (save draft button in sale bill now depends on control room setting)
//   - Answered from KB: jira:MBC-3734 - the Save Draft button in Sale Bill depends on the Control Room setting, so No hides the button.
// Expected:
//   - No Save As Draft button in Sale Bill
// Destructive: yes
// spec-hash: 943ffe8c91bb9997
import { test, expect } from '../../lib/fixtures';

test('Save As Draft button hidden when Sale Bill Draft Required = No → in QA Grocery → set 338 = No → set 338 = Yes → No Save As Draft button in Sale Bill', { tag: ['@TC_CSAL_130', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_130', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Sale Bill Draft Required = No'] });
  // Precondition: Sale Bill Draft Required = No
  await app.ensureSetting('Sale Bill Draft Required = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale Bill Draft Required (CR 4438, label shows as 338) = No
  await app.setSetting('338 = No');
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill footer buttons loaded
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Save & New")]');
  // No Save As Draft button
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnDraft")]');
  await app.screenshot('TC_CSAL_130_no');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Back to Yes
  await app.setSetting('338 = Yes');
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill footer buttons loaded
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Save & New")]');
  // Save As Draft shown
  await app.assertVisible('xpath=//button[starts-with(@id,"btnDraft")]');
  await app.screenshot('TC_CSAL_130_yes');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
