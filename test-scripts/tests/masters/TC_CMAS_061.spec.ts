// TC_CMAS_061: Item Min/Max/Reorder quantities accept whole numbers only
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, boundary, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Quantity tab -> Min Qty 2.5 -> Update -> reopen
//   - KB: tables-item-stock-batch.md#itemmaster (MinimumQuantity, MaximumQuantity, ReorderQuantity, ReorderDays are int); careportal:296541#5, careportal:309503#1 (re-checked)
//   - Open question: re-checked KB - careportal:296541 / 309503 describe Min/Max/Reorder qty fields without decimal rules; only the int columns in the table.
// Expected:
//   - A decimal is not kept (refused or stored as a whole number); record which
// Destructive: yes
// spec-hash: 39142904281158c3
import { test, expect } from '../../lib/fixtures';

test('Item Min/Max/Reorder quantities accept whole numbers only → in QA Billing General → pick QA_Itm_0061 → save → A decimal is not kept (refused or stored as a whole number); record w…', { tag: ['@TC_CMAS_061', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_061', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtProduct', 'QA_Itm_0061');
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
  // Advance Info
  await app.click('#moreInfo');
  await app.sleep(1);
  await app.clickText('Quantity', { optional: true });
  await app.sleep(1);
  // (YAML value, not used by click: Minimum Qty)
  await app.click('xpath=//label[contains(normalize-space(),"Minimum")]/following::input[1]');
  await app.press('2');
  await app.press('.');
  await app.press('5');
  await app.press('Tab');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(3);
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0061');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0061"]]');
  // Edit
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.click('#moreInfo:not(:checked)', { optional: true });
  await app.clickText('Quantity', { optional: true });
  await app.sleep(1);
  await app.readValue('xpath=//label[contains(normalize-space(),"Minimum")]/following::input[1]', 'minq');
  // (YAML value, not used by assert_visible: Never shows 2.5)
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Minimum")]/following::input[1][not(contains(@value,".5"))]');
  await app.screenshot('TC_CMAS_061');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Item list
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    // Search
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0061');
    await app.sleep(3);
    // (YAML value, not used by click: Click the row)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0061"]]', { optional: true });
    // (YAML value, not used by click: Delete (clean-up))
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0061"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
