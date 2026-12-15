// TC_MSTR_078: Station enabled: save a customer or supplier ledger without a station
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-11 (KB careportal_enriched_v5.csv#44127743)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Save refused; Station is a required field while the Station option is on, and can be turned off in settings
// Destructive: yes
// spec-hash: 17e621c0d47894f8
import { test, expect } from '../../lib/fixtures';

test('Station enabled: save a customer or supplier ledger without a station → in QA Billing General → pick QA_NoStn078 → save → Save refused; Station is a required field while the Station option is…', { tag: ['@TC_MSTR_078', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_078', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // QA baseline
  await app.assertSetting('Station Required? = Yes');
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
  // Party name
  await app.fill('#txtlegername', 'QA_NoStn078');
  // Group Sundry Debtors (default)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  await app.press('F10');
  await app.waitText('Invalid StationLinkID');
  // Not saved
  await app.assertVisible('#txtlegername');
  await app.screenshot('TC_MSTR_078');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_NoStn078
  await app.fill('input[placeholder="Search here.."]', 'QA_NoStn078');
  await app.sleep(3);
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NoStn078"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
