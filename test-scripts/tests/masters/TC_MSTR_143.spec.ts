// TC_MSTR_143: Open Master > Inventory Master > Unit
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md UN-01 (KB careportal_enriched_v5.csv#78d0fc17)
//   - Group: Unit master
// Expected:
//   - "Unit List" with a predefined list, Create button
// Destructive: yes
// spec-hash: 398bf39385ee3157
import { test, expect } from '../../lib/fixtures';

test('Open Master > Inventory Master > Unit → in QA Billing General → "Unit List" with a predefined list, Create button', { tag: ['@TC_MSTR_143', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_143', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.fill('input[placeholder="Type to search"]', 'Unit', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Unit
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Unit"]', { insideModal: true });
  await app.waitText('Unit List');
  await app.sleep(2);
  // Create/F2
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]');
  // Column Unit Name
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Unit Name"]');
  // Column UQC
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="UQC"]');
  await app.assertText('PCS-PIECES');
  // Search BOX
  await app.fill('input[placeholder="Search here.."]', 'BOX');
  await app.sleep(2);
  await app.assertText('BOX-BOX');
  // Grid filtered
  await app.assertNoText('PCS-PIECES');
  await app.screenshot('TC_MSTR_143');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
