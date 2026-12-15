// TC_MSTR_008: Create an item with Unit in Decimal = Yes, then = No
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-05 (KB careportal_enriched_v5.csv#7e11d1c2)
//   - Group: J08 Item master CRUD
// Expected:
//   - Yes allows decimal quantities in transactions, No restricts them. The effect in a bill is a J05 concern; here assert only the saved value
// Destructive: yes
// spec-hash: f604c1201c1317a4
import { test, expect } from '../../lib/fixtures';

test('Create an item with Unit in Decimal = Yes, then = No → in QA GST Billing General → pick QA_DecY008_ → save → pick QA_DecN008_ → Yes allows decimal quantities in transactions, No restricts them. The…', { tag: ['@TC_MSTR_008', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_008', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  await app.fill('#txtProduct', 'QA_DecY008_{now}');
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
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take first HSN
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
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Company: Others
  await app.assertValue('#txtcompName', 'Others');
  // Unit in Decimal = Yes
  await app.select('#deciaml', 'Yes');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks opening stock' });
  await app.screenshot('TC_MSTR_008_DecY');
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
  // Product
  await app.fill('#txtProduct', 'QA_DecN008_{now}');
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
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take first HSN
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
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Company: Others
  await app.assertValue('#txtcompName', 'Others');
  // Unit in Decimal = No
  await app.select('#deciaml', 'No');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks opening stock' });
  await app.screenshot('TC_MSTR_008_DecN');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_DecY008_{now}');
  await app.sleep(3);
  // Item listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecY008_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecY008_{now}"]]');
  // Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Unit in Decimal stored
  await app.assertValue('#deciaml', 'Yes');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_DecN008_{now}');
  await app.sleep(3);
  // Item listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecN008_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecN008_{now}"]]');
  // Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Unit in Decimal stored
  await app.assertValue('#deciaml', 'No');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+i');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_DecY008_{now}', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecY008_{now}"]]', { optional: true });
    // Clean-up delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecY008_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+i');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_DecN008_{now}', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecN008_{now}"]]', { optional: true });
    // Clean-up delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_DecN008_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
