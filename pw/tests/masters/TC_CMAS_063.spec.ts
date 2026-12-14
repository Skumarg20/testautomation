// TC_CMAS_063: Item Code Generation = Auto fills the item code; Self leaves it to the user
// Source YAML: testcases/trades/common_masters_admin.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Item Code Required? = Item code; Item Code Generation: = Auto, then Self (chemist Auto, pharma Self)
//   - Manual steps: Item -> Create and look at the Item Code field
//   - KB: settings crawl; control-room-registry.md part-2 (1 Item Code Required?)
// Expected:
//   - Auto: the code is pre-filled; Self: the code is empty and typed by the user
// Destructive: yes
// spec-hash: 9cd913fd57b41fa3
import { test, expect } from '../../lib/fixtures';

test('Item Code Generation = Auto fills the item code; Self leaves it to the user → in QA Chemist → Auto: the code is pre-filled; Self: the code is empty and typed by th…', { tag: ['@TC_CMAS_063', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_063', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Item Code Required? = Item code', 'Item Code Generation: = Auto'] });
  // Precondition: Item Code Required? = Item code
  await app.ensureSetting('Item Code Required? = Item code', { optionalEnv: true });
  // Precondition: Item Code Generation: = Auto
  await app.ensureSetting('Item Code Generation: = Auto', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Item Code Required? = Item code');
  await app.assertSetting('Item Code Required? = Item code');
  await app.setSetting('Item Code Generation: = Auto');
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
  // Auto: Item Code pre-filled (not flagged empty)
  await app.assertNotVisible('xpath=//input[@id="txtItemCode"][contains(@class,"ng-invalid")]');
  // Item Code pre-filled with the next code
  await app.readValue('#txtItemCode', 'icauto');
  await app.screenshot('TC_CMAS_063_auto');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Item Code Generation: = Self');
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
  // Self: Item Code empty
  await app.assertValue('#txtItemCode', '');
  // Type the item code
  await app.fill('#txtItemCode', 'QA_IC_063');
  // Product
  await app.fill('#txtProduct', 'QA_Itm063_TMP');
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
  // Saved: opening stock question
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm063');
  await app.sleep(3);
  // Saved with the typed item code
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]');
  await app.screenshot('TC_CMAS_063');
  await app.cleanup(async () => {
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm063_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm063_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
