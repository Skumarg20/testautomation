// TC_GRBI_317: Valid Item scheme saves with 'Record saved successfully.' and returns to the list
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Sales Promotions = Yes
//   - Data: item 'Tata Salt 1kg' (unit PCS)
//   - Manual steps: F2 -> Scheme Name 'Salt 5+1' -> Item - Free/Discount -> Criteria Item -> From today To today+30, 00:00-23:59, Days All -> F10 -> row: Tata Salt 1kg, Basis '>=', From Qty 5, Unit PCS, Offer Type Free Same Item, Free 1 -> Save
//   - KB: KBM 6.2 saveData (POST SchemeMaster/Save -> 'Record saved successfully.' and navigate to /mstr/scheme/list)
// Expected:
//   - Message 'Record saved successfully.'
//   - The list opens and shows 'Salt 5+1' as Active
// Destructive: yes
// spec-hash: 7ae99d65274237fc
import { test, expect } from '../../lib/fixtures';

test('Valid Item scheme saves with \'Record saved successfully.\' and returns to the li… → in QA Grocery → set Sales Promotions = Yes → save → open Dashboard → Message \'Record saved successfully.\'', { tag: ['@TC_GRBI_317', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_317', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Sales Promotions = Yes'] });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Sales Promotions = Yes');
  await app.assertSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme Name
  await app.fill('xpath=//*[normalize-space(text())="Scheme Name"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', 'QA_Sch317');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.sleep(2);
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.sleep(1);
  await app.clickText('Go To Grid');
  await app.sleep(2);
  // Item cell
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Tab');
  // From Qty 5
  await app.press('5');
  await app.press('Tab');
  await app.press('Tab');
  // Free 1
  await app.press('1');
  await app.press('Tab');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Record saved successfully');
  await app.waitText('Scheme Management');
  // Scheme listed
  await app.assertVisible('xpath=//div[@role="row"][.//*[normalize-space()="QA_Sch317"]]');
  await app.screenshot('TC_GRBI_317');
  await app.cleanup(async () => {
    await app.click('xpath=//div[@role="row"][.//*[normalize-space()="QA_Sch317"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Sales Promotions = No');
  });
});
