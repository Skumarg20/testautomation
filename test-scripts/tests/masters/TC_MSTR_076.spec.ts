// TC_MSTR_076: Save a ledger with the required name empty
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-09 (KB careportal_enriched_v5.csv#5fe16050 (mandatory *); wording UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Save refused, nothing created. Error wording UNVERIFIED
// Destructive: yes
// spec-hash: 77472bd0089e9888
import { test, expect } from '../../lib/fixtures';

test('Save a ledger with the required name empty → in QA Billing General → save → Save refused, nothing created. Error wording UNVERIFIED', { tag: ['@TC_MSTR_076', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_076', createsData: true });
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
  await app.click('#txtlegername');
  // Save with everything empty
  await app.press('F10');
  await app.waitText('Invalid LedgerName');
  await app.assertText('Create Party');
  // Still on the form
  await app.assertVisible('#txtlegername');
  await app.screenshot('TC_MSTR_076');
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
