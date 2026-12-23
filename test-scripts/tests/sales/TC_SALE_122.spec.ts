// TC_SALE_122: Check Reverse Scheme Calculations
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-086 (Sale checklist row 86)
//   - Group: Discount and scheme
//   - Needs: any trade
//   - Data (made by the steps): new item QA_ITEM_<stamp> with Free/Scheme deal 10 + 1 free, M.R.P 120, Sale Rate 100
//   - Settings: Sale Bill Setting > Basic > Net Scheme = Yes with Configure > Reverse Calculation = Yes, Advance > Free Quantity Required in Sale = Yes; all back to No at the end (restore steps are always: true)
// Expected:
//   - Reverse calculation: the Qty typed (11) is the total pieces; the free part is taken out of it: Free = 11 / 10 x 1 = 1.10 and the billed Qty becomes 11 - 1.10 = 9.90
// Known issue: yes
// Destructive: yes
// spec-hash: 11236df0ba4d351f
import { test, expect } from '../../lib/fixtures';

test('Check Reverse Scheme Calculations → in QA Grocery → save → Reverse calculation: the Qty typed (11) is the total pieces; the free…', { tag: ['@TC_SALE_122', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_122', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Net Scheme = Yes with Configure', 'Free Quantity Required in Sale = Yes'] });
  // Precondition: Net Scheme = Yes with Configure
  await app.ensureSetting('Net Scheme = Yes with Configure', { optionalEnv: true });
  // Precondition: Free Quantity Required in Sale = Yes
  await app.ensureSetting('Free Quantity Required in Sale = Yes', { optionalEnv: true });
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
  // Unique QA_ITEM_<stamp> name
  await app.fill('#txtProduct', '{{item_name}}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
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
  // Sale Rate 100
  await app.fill('#txtratea', '100');
  // Free/Scheme: deal 10
  await app.fill('#txtFree', '10');
  // + 1 free
  await app.fill('#txtScheme', '1');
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
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Item saved
  await app.assertText('{ctx.item}');
  await app.clickText('{ctx.item}');
  await app.sleep(1);
  // Item list shows Deal Free 10 + 1
  await app.assertVisible('xpath=//*[normalize-space()="Deal Free"]/following::*[normalize-space()="10 + 1"][1]');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Net Scheme = Yes (enables Configure)
  await app.select('#txtnetScheme', 'Yes');
  await app.sleep(2);
  // Net Scheme > Configure
  await app.click('xpath=//select[@id="txtnetScheme"]/following::button[contains(.,"Configure")][1]');
  await app.waitText('Net Scheme Formula');
  await app.sleep(1);
  // Reverse Calculation = Yes
  await app.select('#reverseCalculation', 'Yes');
  await app.sleep(1);
  await app.assertValue('#reverseCalculation', 'Yes');
  // Save the Net Scheme configuration
  await app.click('xpath=//ngb-modal-window//button[contains(.,"Save")]', { insideModal: true });
  await app.sleep(3);
  // Net Scheme = Yes (saving the popup can reset it)
  await app.select('#txtnetScheme', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtnetScheme', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  // Close the settings panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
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
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Net Scheme kept
  await app.assertValue('#txtnetScheme', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the empty bill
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
  // Fresh sale bill (uses the new settings)
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Free column shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="free"]');
  await app.sleep(3);
  // The fresh bill has loaded (party filled)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search the new item
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  // Qty 11 = billed + free (reverse)
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '11');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(3);
  // Cursor on Free
  await app.assertVisible('#txt-free-0:focus');
  await app.screenshot('TC_SALE_122');
  // Free = 11 / 10 x 1 = 1.1 (deal 10 + 1)
  await app.assertValue('#txt-free-0', '1.1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Net Scheme Allowed ? Yes (asked since Multi Unit is on)
  await app.click('xpath=//div[contains(@class,"modal") and contains(.,"Net Scheme Allowed")]//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Reverse calculation: billed Qty = 11 - 1.1 = 9.90
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"9.90")]');
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // New sale bill
    await app.press('Alt+N');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale Bill Setting (Settings icon)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Net Scheme = Yes (enables Configure)
    await app.select('#txtnetScheme', 'Yes');
    await app.sleep(2);
    // Net Scheme > Configure
    await app.click('xpath=//select[@id="txtnetScheme"]/following::button[contains(.,"Configure")][1]');
    await app.waitText('Net Scheme Formula');
    await app.sleep(1);
    // Reverse Calculation = No
    await app.select('#reverseCalculation', 'No');
    await app.sleep(1);
    await app.assertValue('#reverseCalculation', 'No');
    // Save the Net Scheme configuration
    await app.click('xpath=//ngb-modal-window//button[contains(.,"Save")]', { insideModal: true });
    await app.sleep(3);
    // Net Scheme = No (saving the popup can reset it)
    await app.select('#txtnetScheme', 'No');
    await app.sleep(2);
    await app.assertValue('#txtnetScheme', 'No');
    await app.clickText('Advance Setting', { insideModal: true });
    // Free Quantity Required in Sale = No
    await app.select('#freeQtyConditionOnSale', 'No');
    await app.sleep(2);
    await app.assertValue('#freeQtyConditionOnSale', 'No');
    // Close the settings panel (applies)
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the empty bill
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
    // New sale bill
    await app.press('Alt+N');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale Bill Setting (Settings icon)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Net Scheme kept
    await app.assertValue('#txtnetScheme', 'No');
    await app.press('Escape');
    await app.sleep(2);
    // Esc Close the empty bill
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
  });
});
