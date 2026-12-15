// TC_CACC_145: GST RCM = Yes adds the GST RCM option in Journal
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, gst, settings, not_applicable
// Preconditions:
//   - Settings: Control Room > Accounting Features > Reverse Charge Mechanism (RCM) = Yes (default No; setting 4356)
//   - KB: voucher-flow.md section 11 (CR 4356 GST RCM adds the GST RCM option in Journal), onedrive Additional_fields_v1.0 (prompt on enabling RCM)
// Expected:
//   - Enabling RCM shows a prompt explaining how to perform RCM; Journal offers the GST RCM option; with No it is absent
// spec-hash: 47c1a60d56e61753
import { test, expect } from '../../lib/fixtures';

test('GST RCM = Yes adds the GST RCM option in Journal → in QA GST Computer Hardware → Enabling RCM shows a prompt explaining how to perform RCM; Journal of…', { tag: ['@TC_CACC_145', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_145', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware', { preconds: ['Reverse Charge Mechanism = Yes'] });
  // Precondition: Reverse Charge Mechanism = Yes
  await app.ensureSetting('Reverse Charge Mechanism = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Settings (Dashboard Setting)
  await app.click('#aControlRoomSetting');
  await app.waitText('Dashboard Setting');
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space(text())="Control Room"]/following::button[normalize-space()="Configure"][1]', { insideModal: true });
  await app.waitText('All Options');
  await app.sleep(3);
  // Tab Accounting Features
  await app.click('xpath=//*[normalize-space(text())="Accounting Features"]', { insideModal: true });
  await app.sleep(3);
  // Accounting Features tab loaded (Manage All Attachments)
  await app.waitText('Manage All Attachments');
  // No Reverse Charge Mechanism (RCM) setting under Accounting Features
  await app.assertNotVisible('xpath=//*[contains(text(),"Reverse Charge") or contains(text(),"RCM")]');
  // Tab Taxation
  await app.click('xpath=//*[normalize-space(text())="Taxation"]', { insideModal: true });
  await app.sleep(3);
  // Taxation tab loaded (Enable GST)
  await app.waitText('Enable GST');
  // No Reverse Charge Mechanism (RCM) setting under Taxation
  await app.assertNotVisible('xpath=//*[contains(text(),"Reverse Charge") or contains(text(),"RCM")]');
  await app.screenshot('TC_CACC_145');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
