// TC_SALE_314: Multi unit quantity validation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-042 (Ajay row 42)
//   - Group: Multi store and unit
//   - Manual steps: add item with multi unit->verify quanitity
//   - Needs: any trade
//   - Settings: Control Room 'Multi Unit Required In Sale' = Yes (set by the first steps; QA Grocery cannot switch it back: 'Transaction Found.'); Multi Unit Configure: No. of unit = 2, Rate in Unit in Sale = Unit2, First Wait in Unit = Unit 1 (as found)
//   - Data: each run creates a multi unit item QA_ITEM_<stamp> (BOX / PCS, conversion 10, M.R.P and sale rate 120), not deleted
// Expected:
//   - With conversion 10 (1 Unit-2 PCS = 10 Unit-1 BOX) and rate per Unit-2 = 120: 5 BOX = 60.00; 1 PCS + 5 BOX = 1.5 PCS = 180.00
// Destructive: yes
// spec-hash: 845309266e0f8057
import { test, expect } from '../../lib/fixtures';

test('Multi unit quantity validation → in QA Grocery → set Multi Unit Required In Sale = Yes → save → With conversion 10 (1 Unit-2 PCS = 10 Unit-1 BOX) and rate per Unit-2…', { tag: ['@TC_SALE_314', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_314', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Control Room \'Multi Unit Required In Sale = Yes', 'Multi Unit Configure: No. of unit = 2', 'Rate in Unit in Sale = Unit2', 'First Wait in Unit = Unit 1'] });
  // Precondition: Control Room 'Multi Unit Required In Sale = Yes
  await app.ensureSetting('Control Room \'Multi Unit Required In Sale = Yes', { optionalEnv: true });
  // Precondition: Multi Unit Configure: No. of unit = 2
  await app.ensureSetting('Multi Unit Configure: No. of unit = 2', { optionalEnv: true });
  // Precondition: Rate in Unit in Sale = Unit2
  await app.ensureSetting('Rate in Unit in Sale = Unit2', { optionalEnv: true });
  // Precondition: First Wait in Unit = Unit 1
  await app.ensureSetting('First Wait in Unit = Unit 1', { optionalEnv: true });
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
  // Cursor on Unit-1 (BOX)
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // 5 BOX
  await app.press('5');
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '5');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.sleep(0.5);
  // Rate 120 per PCS (Rate in Unit in Sale = Unit2)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // 5 BOX = 0.5 PCS x 120 = 60.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"60.00")]');
  // Unit-2 (PCS) cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1]');
  await app.sleep(1);
  await app.assertVisible('#txt-unitFromEnteredValue-0:focus');
  await app.press('Control+a');
  // 1 PCS
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-unitFromEnteredValue-0', '1');
  await app.press('Enter', { target: '#txt-unitFromEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  // Keep 5 BOX
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.screenshot('TC_SALE_314');
  // Unit-2: 1.00 PCS
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1][contains(.,"1.00")]');
  // Unit-1: 5.00 BOX
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1][contains(.,"5.00")]');
  // 1 PCS + 5 BOX = 1.5 PCS x 120 = 180.00 (conversion 10)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"180.00")]');
  // Invoice value 180.00
  await app.assertText('180.00');
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Back on the dashboard
    await app.waitText('Getting Started');
  });
});
