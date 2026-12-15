// TC_CMAS_070: Agency Required = No removes Company/Agency from Create Item
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Create Item > Settings icon > Agency Required = No, then Yes
//   - KB: careportal:296644; control-room-registry.md part-2 (9 Agency Master, caption 'Company')
// Expected:
//   - No: the Company field is gone and an item saves without it; Yes: it is shown and required (library case)
// Destructive: yes
// spec-hash: 8d40f3a725a581db
import { test, expect } from '../../lib/fixtures';

test('Agency Required = No removes Company/Agency from Create Item → in QA Billing General → pick QA_Itm070_TMP → save → No: the Company field is gone and an item saves without it; Yes: it i…', { tag: ['@TC_CMAS_070', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_070', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Agency Required = No'] });
  // Precondition: Agency Required = No
  await app.ensureSetting('Agency Required = No', { optionalEnv: true });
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
  // Item settings: Agency Required = No
  await app.formSetting('Is Agency Required? = No');
  // Company hidden
  await app.assertNotVisible('#txtcompName');
  // Product
  await app.fill('#txtProduct', 'QA_Itm070_TMP');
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
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Record saved successfully');
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.formSetting('Is Agency Required? = Yes');
  });
  await app.press('F2', { optional: true });
  await app.sleep(3);
  // Company shown
  await app.assertVisible('#txtcompName');
  // Product
  await app.fill('#txtProduct', 'QA_Itm070b_TMP');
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
  await app.click('#btnSave');
  await app.sleep(2);
  // Save refused: Company flagged
  await app.assertVisible('xpath=//input[@id="txtcompName"][contains(@class,"ng-invalid")]');
  await app.screenshot('TC_CMAS_070');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm070_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm070_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm070_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm070_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
