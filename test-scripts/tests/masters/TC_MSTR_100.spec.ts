// TC_MSTR_100: Item with the same name as an existing item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md IM-05 (UNVERIFIED)
//   - Group: Item master (supporting master data)
// Expected:
//   - UNVERIFIED
// Destructive: yes
// spec-hash: 1738d23029f648c2
import { test, expect } from '../../lib/fixtures';

test('Item with the same name as an existing item → in QA Billing General → pick QA_Itm_0100 → save → UNVERIFIED', { tag: ['@TC_MSTR_100', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_100', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0100');
  // Packing
  await app.fill('#txtPacking', '10s');
  await app.click('#unit');
  // Unit 1st PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  // First tax category
  await app.press('Enter');
  await app.click('#txtcompName');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save base item, packing 10s
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm_0100');
  await app.click('#unit');
  // Unit 1st PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  // First tax category
  await app.press('Enter');
  await app.click('#txtcompName');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Same name, blank packing
  await app.press('F10');
  await app.sleep(2);
  await app.assertText('Packing is required for duplicate product names');
  // Same packing
  await app.fill('#txtPacking', '10s');
  await app.press('F10');
  await app.sleep(2);
  // Same name+packing refused: still on Create Item
  await app.assertText('Create Item');
  await app.assertNoText('Do you want to add item Opening');
  // Different packing (record outcome)
  await app.fill('#txtPacking', '20s');
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_MSTR_100');
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.press('Alt+I');
    await app.waitText('Item List');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0100');
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0100"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0100"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.press('Alt+I');
    await app.waitText('Item List');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm_0100');
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0100"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm_0100"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(3);
});
