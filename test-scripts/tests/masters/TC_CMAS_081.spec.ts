// TC_CMAS_081: Item Opening = No: saving a new item asks no opening question
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Item Opening = No (restore after)
//   - Manual steps: Create Item QA_NoOpen with mandatory fields -> Save
//   - KB: careportal:308279 (with Yes the alert 'Do you want to add item opening' appears)
// Expected:
//   - Item saved with no 'Do you want to add item opening' alert
// Destructive: yes
// spec-hash: c4111d10e9227a58
import { test, expect } from '../../lib/fixtures';

test('Item Opening = No: saving a new item asks no opening question → in QA Billing General → set Item Opening = No → save → open Dashboard → Item saved with no \'Do you want to add item opening\' alert', { tag: ['@TC_CMAS_081', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_081', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Item Opening = No'] });
  // Precondition: Item Opening = No
  await app.ensureSetting('Item Opening = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Item Opening = No');
  await app.assertSetting('Item Opening = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm081_TMP');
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
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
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
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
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
  // Toast
  await app.waitText('Record saved successfully');
  await app.sleep(3);
  // No opening question
  await app.assertNoText('Do you want to add item Opening');
  await app.screenshot('TC_CMAS_081');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm081');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm081_TMP"]]');
  await app.cleanup(async () => {
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm081_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm081_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm081_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm081_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Item Opening = Yes');
  });
});
