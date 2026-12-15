// TC_CMAS_034: Ledger List (Filter / Bottom Details) = Yes shows the filter and bottom detail panel
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, list, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Ledger List (Filter / Bottom Details) = Yes, then No
//   - KB: settings crawl (chemist Yes, pharma No); careportal:306762#0
//   - Answered from KB: careportal:306762 - if party details do not show in the Ledger List, set 'Ledger List (Filter/Bottom Details)' to Yes in Control Room.
// Expected:
//   - Filter and bottom details appear with Yes and are hidden with No
// Destructive: yes
// spec-hash: 0012bfbbeb709bce
import { test, expect } from '../../lib/fixtures';

test('Ledger List (Filter / Bottom Details) = Yes shows the filter and bottom detail… → in QA Billing General → Filter and bottom details appear with Yes and are hidden with No', { tag: ['@TC_CMAS_034', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_034', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ledger List = Yes'] });
  // Precondition: Ledger List = Yes
  await app.ensureSetting('Ledger List = Yes', { optionalEnv: true });
  await app.setSetting('Ledger List (Filter / Bottom Details) = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Filter area shown
  await app.assertText('Filter');
  // Select a party row
  await app.click('xpath=//div[@row-index="0"]', { note: 'Select a party row' });
  await app.sleep(2);
  // Bottom party details panel
  await app.assertText('Mobile');
  await app.screenshot('TC_CMAS_034_yes');
  await app.setSetting('Ledger List (Filter / Bottom Details) = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.assertNoText('Filter');
  await app.screenshot('TC_CMAS_034_no');
  await app.press('Escape');
});
