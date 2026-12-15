// TC_MSTR_077: Save a ledger without an account group
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-10 (KB careportal_enriched_v5.csv#5fe16050 (group is part of the mandatory path); wording UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Save refused. Wording UNVERIFIED
// Destructive: yes
// spec-hash: 11526dd51209a879
import { test, expect } from '../../lib/fixtures';

test('Save a ledger without an account group → in QA Billing General → pick QA_NoGrp077 → save → Save refused. Wording UNVERIFIED', { tag: ['@TC_MSTR_077', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_077', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtlegername', 'QA_NoGrp077');
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  // Clear the group
  await app.press('Delete');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  await app.press('F10');
  await app.sleep(3);
  await app.assertNoText('Record Saved Successfully');
  // Account Group red
  await app.assertVisible('xpath=//input[@id="drpAccountGroup"][contains(@class,"ng-invalid")]');
  await app.screenshot('TC_MSTR_077');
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
  // Search QA_NoGrp077
  await app.fill('input[placeholder="Search here.."]', 'QA_NoGrp077');
  await app.sleep(3);
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NoGrp077"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
