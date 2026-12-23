// TC_MSTR_019: Save with each other mandatory field empty in turn: Unit 1st, HSN/SAC, Tax Category, Company
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-13b (KB careportal_enriched_v5.csv#2ad671cf, vimeo_transcripts_hinglish_english.csv#cfb7a4f2)
//   - Group: J08 Item master CRUD
// Expected:
//   - Each blocks the save. Message text UNVERIFIED. Note HSN/SAC is optional when "HSN/SAC Required?" is No (see IM-17)
// Destructive: yes
// spec-hash: 0ed2e014b1d4a4d8
import { test, expect } from '../../lib/fixtures';

test('Save with each other mandatory field empty in turn: Unit 1st, HSN/SAC, Tax Cate… → in QA GST Grocery → pick QA_Item_Mand → Each blocks the save. Message text UNVERIFIED. Note HSN/SAC is option…', { tag: ['@TC_MSTR_019', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_019', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Grocery');
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create item (F2)
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  // Only the product name
  await app.fill('#txtProduct', 'QA_Item_Mand');
  // F10 Save
  await app.click('#btnSave');
  await app.sleep(2);
  // Message 'Unit required !'
  await app.waitText('Unit required');
  // Unit 1st flagged (!)
  await app.assertVisible('xpath=//input[@id="unit"][contains(@class,"ng-invalid")]');
  // HSN/SAC flagged (!)
  await app.assertVisible('xpath=//input[@id="hsn"][contains(@class,"ng-invalid")]');
  // Tax Category flagged (!)
  await app.assertVisible('xpath=//input[@id="taxxCategory"][contains(@class,"ng-invalid")]');
  // Company flagged (!)
  await app.assertVisible('xpath=//input[@id="txtcompName"][contains(@class,"ng-invalid")]');
  // Not saved: still on Create Item
  await app.assertText('Create Item');
  await app.screenshot('TC_MSTR_019');
  await app.press('Escape');
});
