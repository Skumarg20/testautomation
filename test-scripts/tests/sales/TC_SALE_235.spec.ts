// TC_SALE_235: Check the configuration of Expiry & MFG4 to ensure they are working properly.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-066 (Sale checklist row 66)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Settings (set by the steps in the bill Settings panel > Advance Setting > Expiry & MFG4 > Configure): Expiry Date Required? = Yes, MFG Date Required? = No at the start and end
// Destructive: yes
// spec-hash: 298e1bc501b7b3b0
import { test, expect } from '../../lib/fixtures';

test('Check the configuration of Expiry & MFG4 to ensure they are working properly. → in QA Chemist → save → pick QA_Item_GST12', { tag: ['@TC_SALE_235', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_235', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Settings (gear icon at the top of the bill)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Expiry & MFG4: Configure
  await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
  await app.waitText('Expiry Date Required?');
  await app.sleep(1);
  // Precondition: Expiry Date Required? = Yes
  await app.select('#isExpiaryDate', 'Yes');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#isExpiaryDate >> visible=true', 'Yes');
  // MFG Date Required? = Yes
  await app.select('#txtMfgDateRequired', 'Yes');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#txtMfgDateRequired >> visible=true', 'Yes');
  // Save the Expiry & MFG4 settings
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(3);
  // Only if the app asks: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Expiry Date Required = Yes: the bill grid has the Exp. Date column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="expiryDate"][not(ancestor::ngb-modal-window)] >> visible=true');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // MFG Date Required = Yes: the batch window shows the Mfg. Date column
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell") and @col-id="mfgDate"]', { note: 'MFG Date Required = Yes: the batch window shows the Mfg. Date column' });
  // and the Exp. Date column
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell") and @col-id="expiryDate"]');
  await app.screenshot('TC_SALE_235_mfg_on');
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Settings (gear icon at the top of the bill)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Expiry & MFG4: Configure
  await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
  await app.waitText('Expiry Date Required?');
  await app.sleep(1);
  // Current value Yes
  await app.assertValue('#txtMfgDateRequired', 'Yes');
  // MFG Date Required? = No
  await app.select('#txtMfgDateRequired', 'No');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#txtMfgDateRequired >> visible=true', 'No');
  // Current value Yes
  await app.assertValue('#isExpiaryDate', 'Yes');
  // Expiry Date Required? = No
  await app.select('#isExpiaryDate', 'No');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#isExpiaryDate >> visible=true', 'No');
  // Save the Expiry & MFG4 settings
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(3);
  // Only if the app asks: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Expiry Date Required = No: no Exp. Date column in the bill grid
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="expiryDate"][not(ancestor::ngb-modal-window)]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Batch window is open
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell") and @col-id="batchName"]', { note: 'Batch window is open' });
  // MFG Date Required = No: no Mfg. Date column
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell") and @col-id="mfgDate"]');
  // Expiry Date Required = No: no Exp. Date column in the batch window
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-header-cell") and @col-id="expiryDate"]', { note: 'Expiry Date Required = No: no Exp. Date column in the batch window' });
  await app.screenshot('TC_SALE_235_exp_off');
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.cleanup(async () => {
    // Escape clears the unfinished line
    await app.press('Escape');
    await app.sleep(2);
    // Escape again closes the bill
    await app.press('Escape');
    await app.sleep(2);
    // App asks: exit without saving?
    await app.waitText('without saving', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard first
    await app.press('Alt+H');
    await app.sleep(3);
    // Only if an unsaved bill was open: Yes, leave it
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard loaded
    await app.waitText('Welcome To Marg Books');
    await app.sleep(3);
    // The bill is closed
    await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
    // New sale bill (Alt+N)
    await app.press('Alt+N');
    // Sale bill opens
    await app.waitText('Bill No.');
    await app.sleep(3);
    // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
    await app.click('xpath=//input[contains(@class,"mydate")]');
    // Accept today's date; Cash Account and the bill number fill in
    await app.press('Enter');
    await app.sleep(4);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
    // First Barcode cell
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
    // Bill Settings (gear icon at the top of the bill)
    await app.click('#aControlRoomSetting');
    await app.sleep(3);
    // Advance Setting tab
    await app.click('xpath=(//tabs//ul/li)[last()]');
    await app.sleep(2);
    // Expiry & MFG4: Configure
    await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
    await app.waitText('Expiry Date Required?');
    await app.sleep(1);
    // Put Expiry Date Required? back to Yes
    await app.select('#isExpiaryDate', 'Yes');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#isExpiaryDate >> visible=true', 'Yes');
    // MFG Date Required? stays No (as before)
    await app.select('#txtMfgDateRequired', 'No');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#txtMfgDateRequired >> visible=true', 'No');
    // Save the Expiry & MFG4 settings
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
    await app.sleep(3);
    // Close the settings panel
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.sleep(3);
    // Only if the app asks: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Back to the dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // New sale bill (Alt+N)
    await app.press('Alt+N');
    // Sale bill opens
    await app.waitText('Bill No.');
    await app.sleep(3);
    // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
    await app.click('xpath=//input[contains(@class,"mydate")]');
    // Accept today's date; Cash Account and the bill number fill in
    await app.press('Enter');
    await app.sleep(4);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
    // First Barcode cell
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
    // Exp. Date column is back on a fresh bill
    await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="expiryDate"][not(ancestor::ngb-modal-window)] >> visible=true');
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.sleep(3);
    // Only if the app asks: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Back to the dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
