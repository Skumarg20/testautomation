// TC_SALE_101: Net scheme below threshold
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-136 (Ajay row 136)
//   - Group: Discount and scheme
//   - Manual steps: Bill below threshold
//   - Needs: any trade
//   - Data (made by the steps): new item QA_ITEM_<stamp> with Free/Scheme deal 10 + 1 free, M.R.P 120, Sale Rate 100 (no stock; negative stock allowed in QA Grocery)
//   - Settings: Sale Bill Setting > Basic > Net Scheme = Yes (formula 0.45 * Rate, 2 decimals, Reverse Calculation No) and Advance > Free Quantity Required in Sale = Yes during the case; both back to No at the end
// Expected:
//   - Net scheme should not apply: qty 5 of a 10+1 item (below the deal) gets Free 0.00, no Scheme line in Discount Info, Total Disc. 0.00, Invoice Value 500.00
// Destructive: yes
// spec-hash: 60568337bdb0bdc9
import { test, expect } from '../../lib/fixtures';

test('Net scheme below threshold → in QA Grocery → save → Net scheme should not apply: qty 5 of a 10+1 item (below the deal) ge…', { tag: ['@TC_SALE_101', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_101', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Net Scheme = Yes', 'Free Quantity Required in Sale = Yes during the case'] });
  // Precondition: Net Scheme = Yes
  await app.ensureSetting('Net Scheme = Yes', { optionalEnv: true });
  // Precondition: Free Quantity Required in Sale = Yes during the case
  await app.ensureSetting('Free Quantity Required in Sale = Yes during the case', { optionalEnv: true });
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
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('A');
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
  // Net Scheme = Yes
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
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Type the new item
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty 5: below the deal of 10
  await app.press('5');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Cursor on Free
  await app.assertVisible('#txt-free-0:focus');
  // No free: 5 is below the 10+1 deal
  await app.assertValue('#txt-free-0', '0');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Line done
  await app.assertVisible('#txt-itemLinkID-1');
  // Free 0.00 on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.00")]');
  // Amount 5 x 100 = 500.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"500.00")]');
  // No net scheme line in Discount Info
  await app.assertNotVisible('xpath=//*[normalize-space(text())="Scheme."]');
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Total Disc.") and contains(normalize-space(.),"0.00")]');
  // Invoice Value 500.00: net scheme not applied
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"500.00")]');
  await app.screenshot('TC_SALE_101');
  // Esc Close the bill
  await app.press('Escape');
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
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
    // Net Scheme = No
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
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
