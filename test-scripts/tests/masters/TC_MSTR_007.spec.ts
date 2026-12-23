// TC_MSTR_007: Exempt / nil-rated / 0% tax category on an item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-04c (n/a)
//   - Group: J08 Item master CRUD
// Expected:
//   - Exempt / nil-rated items use the tax categories GST Sale-Exempt, GST Sale-Nil Rated (or GST Sale Tax Free); they bill with GST 0
// spec-hash: f31573a3b4de8078
import { test, expect } from '../../lib/fixtures';

test('Exempt / nil-rated / 0% tax category on an item → in QA GST Automobile → pick QA_Tmp_Cat → Exempt / nil-rated items use the tax categories GST Sale-Exempt, GST…', { tag: ['@TC_MSTR_007', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_007', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  await app.fill('#txtProduct', 'QA_Tmp_Cat');
  await app.sleep(4);
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="PCS"]');
  await app.sleep(1.5);
  await app.click('#hsn');
  await app.press('Control+A');
  // HSN 3004
  await app.press('3');
  await app.press('0');
  await app.press('0');
  await app.press('4');
  await app.sleep(2.5);
  await app.click('xpath=(//*[@role="listbox"]//*[@role="option"])[1]');
  await app.sleep(1.5);
  await app.click('#taxxCategory');
  // Type 'Ex' in Tax Category
  await app.press('E');
  await app.press('x');
  await app.sleep(2.5);
  // Category offered: GST Sale-Exempt
  await app.assertVisible('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="GST Sale-Exempt"]');
  // Category offered: GST Sale-Nil Rated
  await app.assertVisible('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="GST Sale-Nil Rated"]');
  // Category offered: GST Sale Tax Free
  await app.assertVisible('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="GST Sale Tax Free"]');
  await app.screenshot('TC_MSTR_007');
  await app.press('Escape');
  await app.press('Escape');
});
