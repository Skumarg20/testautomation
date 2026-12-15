// TC_MSTR_015: Delete an item that has no transactions
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-11 (KB careportal_enriched_v5.csv#88f4cfd3)
//   - Group: J08 Item master CRUD
// Expected:
//   - Click delete icon, confirm "Yes"; message "Record deleted successfully"; item disappears from the list
// Destructive: yes
// spec-hash: b8d8504de293925a
import { test, expect } from '../../lib/fixtures';

test('Delete an item that has no transactions → in QA Billing General → pick QA_Itm015_TMP → save → pick QA_Itm015 → Click delete icon, confirm "Yes"; message "Record deleted successfull…', { tag: ['@TC_MSTR_015', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_015', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm015_TMP');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // HSN/SAC
  await app.click('#hsn');
  await app.sleep(1);
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search QA_Itm015
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm015');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm015_TMP"]]');
  // Select the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm015_TMP"]]', { note: 'Select the row' });
  // Delete on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm015_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  await app.assertText('Record deleted successfully');
  await app.screenshot('TC_MSTR_015');
  await app.sleep(2);
  // Search QA_Itm015
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm015');
  await app.sleep(2.5);
  // Item gone from the Item List
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm015_TMP"]]');
  await app.assertVisible('input[placeholder="Search here.."]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
