// TC_GRBI_374: Manually typed free quantity is not overwritten by the batch scheme
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Free Quantity Required in Sale = Yes
//   - Data: item with batch scheme 5+1
//   - Manual steps: Sale bill -> qty 5 -> type Free 2 manually -> move to the next cell
//   - KB: transaction-flow.md 7y gate 3 (manualfree != quantity; fails when the user typed the free qty manually)
// Expected:
//   - Free stays 2
// Destructive: yes
// spec-hash: 50bbb7cd69d35183
import { test, expect } from '../../lib/fixtures';

test('Manually typed free quantity is not overwritten by the batch scheme → in QA Grocery → pick QA_Itm_374_ → save → Free stays 2', { tag: ['@TC_GRBI_374', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_374', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Free Quantity Required in Sale = Yes'] });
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
  // Unique QA_ item for this case
  await app.fill('#txtProduct', 'QA_Itm_374_{now}');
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
  // M.R.P 50
  await app.fill('#txtmrp', '50');
  // Sale Rate 50
  await app.fill('#txtratea', '50');
  // Free/Scheme: deal 5
  await app.fill('#txtFree', '5');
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
  await app.press('5');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('5');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Cursor on Free
  await app.assertVisible('#txt-free-0:focus');
  // Scheme 5+1 gives Free 1 for qty 5
  await app.assertValue('#txt-free-0', '1');
  // Type Free 2 by hand
  await app.fill('#txt-free-0', '2');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Line done
  await app.assertVisible('#txt-itemLinkID-1');
  // Free stays 2 (manual value not replaced by 1)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"2.00")]');
  await app.screenshot('TC_GRBI_374');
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
