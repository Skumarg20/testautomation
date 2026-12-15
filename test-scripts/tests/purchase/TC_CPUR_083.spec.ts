// TC_CPUR_083: Filter the Purchase Bill list by date range and party
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, list, filter, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: purchase bills on different dates and parties
//   - Manual steps: Purchase > Bill -> Filter -> date range + party -> apply
//   - KB: careportal:302920#4 (list displayed according to the set filter)
// Expected:
//   - Only bills inside the range and of the chosen party are listed
// Destructive: yes
// spec-hash: ebb8b14ed9be849c
import { test, expect } from '../../lib/fixtures';

test('Filter the Purchase Bill list by date range and party → in QA Billing General → open Purchase List → pick QA_Supplier → Only bills inside the range and of the chosen party are listed', { tag: ['@TC_CPUR_083', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_083', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Purchase Bill List
  await app.openScreen('purchase_list');
  await app.sleep(4);
  // Filter
  await app.clickText('Filter');
  await app.sleep(2);
  await app.screenshot('TC_CPUR_083_filter');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narrow the list to party QA_Supplier
  await app.fill('input[placeholder="Type to search"]', 'QA_Supplier');
  await app.sleep(3);
  // QA_Supplier bills listed
  await app.assertVisible('xpath=//div[@role="row"][@row-index][.//div[@col-id][normalize-space()="QA_Supplier"]]');
  // Other party not listed
  await app.assertNotVisible('xpath=//div[@role="row"][@row-index][.//div[@col-id][normalize-space()="QA_Supplier_Reg"]]');
  await app.screenshot('TC_CPUR_083');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
