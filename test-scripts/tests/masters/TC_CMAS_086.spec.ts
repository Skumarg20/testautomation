// TC_CMAS_086: Item rate typed with 3 decimals is capped at 2 decimals in the rate editor
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, boundary, defect, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Decimal for Sale Rate = 3 (if offered; crawl value 2)
//   - Manual steps: Create Item -> Sale Rate 10.125
//   - KB: item-master-flow.md#18 (MRP/sale/purchase/cost editor mask hard-coded decimalMask=2 regardless of tenant precision)
// Expected:
//   - Expected: the tenant decimal setting is honoured; KB predicts typing stops at 2 decimals
// Destructive: yes
// spec-hash: df729ab2b72124fa
import { test, expect } from '../../lib/fixtures';

test('Item rate typed with 3 decimals is capped at 2 decimals in the rate editor → in QA Billing General → Expected: the tenant decimal setting is honoured; KB predicts typing…', { tag: ['@TC_CMAS_086', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_086', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Decimal for Sale Rate = 3'] });
  // Precondition: Decimal for Sale Rate = 3
  await app.ensureSetting('Decimal for Sale Rate = 3', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Decimal for Sale Rate = 3');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Dec3_Item_086');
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
  // Sale Rate
  await app.click('#txtratea');
  await app.press('Control+a');
  // Sale Rate 10.125 key by key
  await app.press('1');
  await app.press('0');
  await app.press('.');
  await app.press('1');
  await app.press('2');
  await app.press('5');
  await app.sleep(1);
  await app.screenshot('TC_CMAS_086_typed');
  // Requirement: 3 decimals kept (KB predicts defect 10.12)
  await app.assertValue('#txtratea', '10.125');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Dec3_Item_086');
  await app.sleep(3);
  // Item is the selected first row
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[normalize-space()="QA_Dec3_Item_086"]');
  // F3 = Modify
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Dec3_Item_086');
  // Saved value same as on screen
  await app.assertValue('#txtratea', '10.125');
  await app.screenshot('TC_CMAS_086');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Item list (clean-up)
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_Dec3_Item_086');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dec3_Item_086"]]', { optional: true });
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Dec3_Item_086"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
    // Put back (QA baseline 2)
    await app.setSetting('Decimal for Sale Rate = 2');
  });
});
