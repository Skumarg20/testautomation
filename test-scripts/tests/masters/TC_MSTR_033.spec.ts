// TC_MSTR_033: Search / filter the Item List by the new item name
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-18 (n/a (Item List per careportal_enriched_v5.csv#ce983a40))
//   - Group: J08 Item master CRUD
// Expected:
//   - New item is found; list shows only matching rows. Search control behaviour UNVERIFIED
// Destructive: yes
// spec-hash: 7b28e2dfcde6e20d
import { test, expect } from '../../lib/fixtures';

test('Search / filter the Item List by the new item name → in QA GST Billing General → pick QA_Item_GST12 → New item is found; list shows only matching rows. Search control beha…', { tag: ['@TC_MSTR_033', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_033', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Matching row shown
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // Others filtered out
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST5"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]');
  await app.sleep(2);
  await app.assertText('IGST');
  await app.assertText('CGST');
  await app.screenshot('TC_MSTR_033');
  // Clear
  await app.fill('input[placeholder="Search here.."]', '');
  await app.sleep(3);
  // All items back
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST5"]]');
});
