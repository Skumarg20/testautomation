// TC_MSTR_024: Duplicates allowed, same name but different item code still shows a duplicate error
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-14d (KB support_tickets_vectordb.csv#5c9c9526, jira_vectordb.csv#cf103c92)
//   - Group: J08 Item master CRUD
// Expected:
//   - Reported defect (support ticket): error shown although duplicates are allowed. Record as regression check
// Destructive: yes
// spec-hash: 5a7b385c1db7ee88
import { test, expect } from '../../lib/fixtures';

test('Duplicates allowed, same name but different item code still shows a duplicate e… → in QA GST Billing General → Reported defect (support ticket): error shown although duplicates are…', { tag: ['@TC_MSTR_024', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_024', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item Code field shown (restored after)
  await app.setSetting('Item Code Required? = Only Transaction');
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
  // Item Code QA0241
  await app.fill('xpath=//label[contains(normalize-space(),"Item Code")]/following::input[1]', 'QA0241');
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0024');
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
  // Save
  await app.press('F10');
  // Saved
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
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
  // Item Code QA0242
  await app.fill('xpath=//label[contains(normalize-space(),"Item Code")]/following::input[1]', 'QA0242');
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0024');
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
  // Save
  await app.press('F10');
  // Saved
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0024');
  await app.sleep(3);
  // (YAML value, not used by assert_visible: Two rows listed)
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0024"]])[2]');
  await app.screenshot('TC_MSTR_024');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Item list
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    // Search
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0024');
    await app.sleep(3);
    // (YAML value, not used by click: Click the row)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0024"]]', { optional: true });
    // (YAML value, not used by click: Delete (clean-up))
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0024"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Item list
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    // Search
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0024');
    await app.sleep(3);
    // (YAML value, not used by click: Click the row)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0024"]]', { optional: true });
    // (YAML value, not used by click: Delete (clean-up))
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0024"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
