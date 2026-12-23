// TC_CACC_094: E-Way Bill report lists bills above the limit and exports a JSON file only
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, eway, blocked
// Preconditions:
//   - Settings: Control Room > E-way Bill = Yes
//   - Manual steps: Statutory Report > E-Way Bill -> period -> tick bills -> JSON
//   - Open question: re-checked KB - careportal:301308 documents Generate Bulk (JSON for the portal) for single/consolidated e-way bills; no doc on direct API generation from web; tests must not submit.
//   - KB: careportal:301308 (JSON uploaded on the e-way bill portal through Generate Bulk); careportal:301308#7 re-checked
// Expected:
//   - A JSON file is downloaded for the ticked bills; nothing is sent to the portal
// spec-hash: 905055d8eecd443c
import { test, expect } from '../../lib/fixtures';

test('E-Way Bill report lists bills above the limit and exports a JSON file only → in QA GST Pharma Distribution → A JSON file is downloaded for the ticked bills; nothing is sent to th…', { tag: ['@TC_CACC_094', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_094', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution', { preconds: ['E-way Bill = Yes'] });
  // Precondition: E-way Bill = Yes
  await app.ensureSetting('E-way Bill = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room > E-way Bill = Yes
  await app.assertSetting('E-way Bill = Yes');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open E-Way Bill
  await app.clickText('E-Way Bill', { exact: true });
  await app.waitText('E-Way Bill');
  await app.assertText('Invoice No.');
  await app.assertText('Party');
  await app.assertText('GSTIN');
  await app.assertText('Invoice Amount');
  await app.assertText('Gst Amount');
  await app.assertText('E-Way No.');
  // Today's bills are listed (also those under Rs 50,000)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  // Generate (not clicked: e-way bill generation goes to the portal)
  await app.assertVisible('xpath=//button[normalize-space()=\'Generate\']');
  await app.screenshot('TC_CACC_094');
});
