// TC_MSTR_017: Delete an item with zero stock but with no transactions vs stock > 0
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-12b (KB careportal_enriched_v5.csv#e5839768)
//   - Group: J08 Item master CRUD
// Expected:
//   - KB states deletion is allowed only for items with no transactions or zero stock quantity. The two clauses are joined by "or"; combination behaviour UNVERIFIED (Q6)
// Destructive: yes
// spec-hash: bb104e5e5f06ad3e
import { test, expect } from '../../lib/fixtures';

test('Delete an item with zero stock but with no transactions vs stock > 0 → in QA Billing General → pick QA_Itm017_A → save → KB states deletion is allowed only for items with no transactions or…', { tag: ['@TC_MSTR_017', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_017', createsData: true });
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
  await app.fill('#txtProduct', 'QA_Itm017_A');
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
  // Search QA_Itm017
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm017');
  await app.sleep(2.5);
  // Select the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm017_A"]]', { note: 'Select the row' });
  // Delete on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm017_A"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  await app.assertText('Record deleted successfully');
  await app.sleep(2);
  // Search QA_Itm017
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm017');
  await app.sleep(2.5);
  // Item A gone
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm017_A"]]');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // Select the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]', { note: 'Select the row' });
  // Delete on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.sleep(1.5);
  // Yes if the confirm is asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Not deleted
  await app.assertNoText('Record deleted successfully');
  await app.screenshot('TC_MSTR_017');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.fill('input[placeholder="Search here.."]', '');
  await app.sleep(1);
  // Search QA_Item_GST12
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  // QA_Item_GST12 still in the Item List
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
