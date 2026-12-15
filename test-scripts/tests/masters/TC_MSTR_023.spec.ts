// TC_MSTR_023: Duplicates allowed: same Product Name, one with packing and one with blank packing
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-14c (KB jira_vectordb.csv#96ce16cc, #b94b330c, #5f9b196c)
//   - Group: J08 Item master CRUD
// Expected:
//   - Jira lists this as a case to test; expected result UNVERIFIED (ticket "product dup - allow item name but packing blank - save")
// Destructive: yes
// spec-hash: 3ee63e2be8f07ed2
import { test, expect } from '../../lib/fixtures';

test('Duplicates allowed: same Product Name, one with packing and one with blank pack… → in QA GST Billing General → Jira lists this as a case to test; expected result UNVERIFIED (ticket…', { tag: ['@TC_MSTR_023', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_023', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // restored after
  await app.setSetting('Product Name Duplicate allowed? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0023');
  // Packing
  await app.fill('#txtPacking', '1X10');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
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
  // Tax Category: GST Sale - 12%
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
  // Save first item with packing 1X10
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0023');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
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
  // Tax Category: GST Sale - 12%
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
  // Save, packing blank
  await app.press('F10');
  // Expected per code (Item Code off)
  await app.waitText('Packing Is Required For Duplicate Product Names');
  await app.screenshot('TC_MSTR_023');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Item list
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    // Search
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0023');
    await app.sleep(3);
    // (YAML value, not used by click: Click the row)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0023"]]', { optional: true });
    // (YAML value, not used by click: Delete (clean-up))
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0023"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
