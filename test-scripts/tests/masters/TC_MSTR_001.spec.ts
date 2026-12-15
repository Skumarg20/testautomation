// TC_MSTR_001: Open Master > Inventory Master > Item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-01 (KB careportal_enriched_v5.csv#ce983a40, #7e11d1c2)
//   - Group: J08 Item master CRUD
// Expected:
//   - "Item List" window appears with a "Create" button
// Destructive: yes
// spec-hash: 6ac1c3df6667b4d0
import { test, expect } from '../../lib/fixtures';

test('Open Master > Inventory Master > Item → in QA Billing General → "Item List" window appears with a "Create" button', { tag: ['@TC_MSTR_001', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_001', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Inventory Master > Item
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  await app.assertText('Item List');
  // Create (F2)
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]');
  // Search box
  await app.assertVisible('input[placeholder="Search here.."]');
  // Column Product
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Product"]');
  // Column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Column Company
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Company"]');
  // Column Stock
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Stock"]', { note: 'Column Stock' });
  // Column Unit
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Unit"]');
  // Column Sale Rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Sale Rate"]');
  // Row Delete button
  await app.assertVisible('xpath=(//button[starts-with(@id,"Griddeletetbtn")])[1]');
  // Tax Info panel
  await app.assertText('HSN');
  await app.assertText('IGST');
  await app.screenshot('TC_MSTR_001');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
