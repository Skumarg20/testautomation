// TC_MSTR_012: Edit an item: select row, press F3, change HSN/SAC, click Update
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-09 (KB careportal_enriched_v5.csv#f1ae949c)
//   - Group: J08 Item master CRUD
//   - Data: HSN 3004 (QA_HSN_4) exists in the HSN/SAC master
// Expected:
//   - "Modify Item" opens; after Update the item's HSN/SAC shows the new code
// Destructive: yes
// spec-hash: e2c4205a4573b5a1
import { test, expect } from '../../lib/fixtures';

test('Edit an item: select row, press F3, change HSN/SAC, click Update → in QA GST Pharma Distribution → pick QA_Item_Exempt → "Modify Item" opens; after Update the item\'s HSN/SAC shows the new co…', { tag: ['@TC_MSTR_012', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_012', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Search QA_Item_Exempt
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_Exempt');
  await app.sleep(2.5);
  // Item is the selected first row
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[normalize-space()="QA_Item_Exempt"]');
  // F3 = Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Item_Exempt');
  // HSN/SAC
  await app.click('#hsn');
  await app.press('Control+A');
  // New HSN 3004
  await app.press('3');
  await app.press('0');
  await app.press('0');
  await app.press('4');
  await app.sleep(2);
  // Pick 3004
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="3004"]', { note: 'Pick 3004' });
  await app.sleep(1);
  await app.assertValue('#hsn', '3004');
  // F10 Update
  await app.click('#btnSave');
  await app.sleep(3);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Search QA_Item_Exempt
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_Exempt');
  await app.sleep(2.5);
  // Item is the selected first row
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[normalize-space()="QA_Item_Exempt"]');
  // F3 = Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Item_Exempt');
  // After Update the item's HSN/SAC shows 3004 (QA_HSN_4)
  await app.assertValue('#hsn', '3004         QA_HSN_4');
  await app.screenshot('TC_MSTR_012');
  await app.press('Escape');
});
