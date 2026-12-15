// TC_SALE_318: If multi-unit is enable first focus will move to unit 2 column after that unit1 column (Control Room Base Work this)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-018 (Sale checklist row 18)
//   - Group: Multi store and unit
//   - Needs: changes tenant settings, xdist group
// Destructive: yes
// spec-hash: 5859c3d5b73ab5ab
import { test, expect } from '../../lib/fixtures';

test('If multi-unit is enable first focus will move to unit 2 column after that unit1… → in QA Grocery → set Multi Unit Required In Sale = Yes → save → set Multi Unit Required In Sale = No', { tag: ['@TC_SALE_318', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_318', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shows Unit-2 / Conversion in Create Item and the bill
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Unique QA_ITEM_<stamp> name (multi unit item)
  await app.fill('#txtProduct', '{{item_name}}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  // Unit 1st = BOX
  await app.fill('#unit', 'BOX');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit');
  // Unit-2 = PCS
  await app.fill('#secUnit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  // Conversion 10 (1 PCS = 10 BOX)
  await app.fill('#txtunitConversion', '10');
  await app.assertValue('#secUnit', 'PCS');
  await app.assertValue('#txtunitConversion', '10');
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
  // Q opens Select Agency with QA_Agency
  await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
  await app.sleep(2);
  await app.waitText('Select Agency');
  // Pick QA_Agency
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Pick QA_Agency' });
  await app.sleep(1);
  await app.assertValue('#txtcompName', 'QA_Agency');
  // M.R.P 120
  await app.fill('#txtmrp', '120');
  // Sale Rate 120
  await app.fill('#txtratea', '120');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Unit-2 column in the bill
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitFromEnteredValue"]');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  // Search the new item
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter');
  await app.sleep(2.5);
  // Take the item if the list is still open
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="{ctx.item}"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  await app.sleep(2.5);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-0:focus');
  // Unit-2 header = PCS
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitFromEnteredValue"][contains(.,"PCS")]');
  // Unit-1 header = BOX
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitToEnteredValue"][contains(.,"BOX")]');
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  // Expected: cursor first on Unit-2 (PCS) qty column
  await app.assertVisible('#txt-unitFromEnteredValue-0:focus');
  await app.press('Control+a');
  // 5 PCS
  await app.press('5');
  await app.press('Enter', { target: '#txt-unitFromEnteredValue-0' });
  await app.sleep(2);
  // Next: Unit-1 (BOX)
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // 1 BOX
  await app.press('1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.screenshot('TC_SALE_318_on');
  // Unit-2: 5 PCS
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1][contains(.,"5.00")]');
  // Unit-1: 1 BOX
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1][contains(.,"1.00")]');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Multi Unit Required In Sale = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Multi unit off: no Unit-2 column
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitFromEnteredValue"]');
  // No Unit-1 column
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitToEnteredValue"]');
  // One Qty column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="quantity"]');
  await app.screenshot('TC_SALE_318_off');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Put back (runner also restores)
    await app.setSetting('Multi Unit Required In Sale = Yes');
  });
});
