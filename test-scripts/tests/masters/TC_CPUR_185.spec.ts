// TC_CPUR_185: 'Item Opening' = No skips the opening question when creating an item
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, opening, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Item Opening = No (crawl shows Yes)
//   - Manual steps: Master > Inventory Master > Item -> Create -> Save
//   - Answered from KB: careportal:308279 - opening stock is fed while creating an item only when Control Room 'Item Opening' = Yes; design doc Item_Opening_v1.0 - 'Only on Item creation, Item Opening option shall come' (after Save the user is taken to the opening stock screen).
//   - KB: vimeo:1230185023#10 (opening prompt after item create), crawl settings 'Item Opening = Yes'; careportal:308279#0, Item_Opening_v1.0.docx#1.2
// Expected:
//   - No opening question appears after saving the item
// Destructive: yes
// spec-hash: 1dd7a6e8daaa6f79
import { test, expect } from '../../lib/fixtures';

test('\'Item Opening\' = No skips the opening question when creating an item → in QA GST Billing General → set Item Opening = No → save → No opening question appears after saving the item', { tag: ['@TC_CPUR_185', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_185', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Item Opening = No'] });
  // Precondition: Item Opening = No
  await app.ensureSetting('Item Opening = No', { optionalEnv: true });
  // CR 4334 = No (runner puts Yes back)
  await app.setSetting('Item Opening = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_NoOpening_185');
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
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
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
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.sleep(3);
  // Item Opening = No: no opening question
  await app.assertNoText('Do you want to add item Opening');
  // Safety: close the question if it appeared anyway
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_NoOpening_185');
  await app.sleep(3);
  // Item saved and listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_NoOpening_185"]]');
  await app.screenshot('TC_CPUR_185');
  await app.cleanup(async () => {
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_NoOpening_185"]]', { optional: true });
    // Clean-up: delete the item
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_NoOpening_185"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
});
