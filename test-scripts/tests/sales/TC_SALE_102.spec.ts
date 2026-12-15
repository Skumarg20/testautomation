// TC_SALE_102: Net scheme above threshold
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-137 (Ajay row 137)
//   - Group: Discount and scheme
//   - Manual steps: Bill above threshold
//   - Needs: any trade
// Expected:
//   - Net scheme should apply correctly
// Destructive: yes
// spec-hash: fce35fbcd4c7351f
import { test, expect } from '../../lib/fixtures';

test('Net scheme above threshold → in QA Grocery → pick QA_Itm_102_ → save → Net scheme should apply correctly', { tag: ['@TC_SALE_102', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_102', createsData: true });
  await app.useCompany('QA Grocery');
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
  // Unique QA_ item for this case
  await app.fill('#txtProduct', 'QA_Itm_102_{now}');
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
  // M.R.P 100
  await app.fill('#txtmrp', '100');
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
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Type the case item
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('5');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Through Free (auto scheme)
  await app.press('Enter');
  await app.sleep(2);
  // Fractional free asks 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // Answer Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Free 1.5 worked out
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.5")]');
  // 0.5 x 100 = 50 (formula 1)
  await app.assertVisible('xpath=//*[normalize-space(text())="Scheme."]/following::*[contains(normalize-space(.),"50.00")][1]');
  // 1500 - 50
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"1,450.00")]');
  await app.screenshot('TC_SALE_102');
  // Close the bill without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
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
  });
});
