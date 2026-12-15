// TC_SALE_231: After Selecting any item in bill check that sale rate picks automatically. Check Both Case Item Wise And Batch Wise Rates.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-025 (Sale checklist row 25)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Settings (Sale bill > Settings > Advance Setting): Rates Pick from Item Master or Batch = Batchwise and Default Billing Rate = M.R.P. (QA Chemist values); the steps switch Rates Pick to ItemWise and back
//   - Data: QA_Item_GST12 item master M.R.P. 120; batch QAR1 M.R.P. 130, batch QAB1 M.R.P. 120
// Expected:
//   - Batchwise: the billed rate comes from the selected batch (QAR1 -> 130.00, QAB1 -> 120.00)
//   - ItemWise: the billed rate comes from the item master (QAR1 line -> 120.00)
// Destructive: yes
// spec-hash: 2a14a13cb5b52268
import { test, expect } from '../../lib/fixtures';

test('After Selecting any item in bill check that sale rate picks automatically. Chec… → in QA Chemist → pick QA_Item_GST12 → Batchwise: the billed rate comes from the selected batch (QAR1 -> 130…', { tag: ['@TC_SALE_231', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_231', verifiedOn: '2026-11-19', createsData: false });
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
  // Rates Pick from Item Master or Batch = Batchwise (QA Chemist value)
  await app.select('#rateFromMasterBatchDate', 'Batchwise', { note: 'Rates Pick from Item Master or Batch = Batchwise (QA Chemist value)' });
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#rateFromMasterBatchDate >> visible=true', 'Batchwise');
  // Default Billing Rate = M.R.P. (QA Chemist value)
  await app.select('#DefaultBillingRate', 'M.R.P.');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#DefaultBillingRate >> visible=true', 'M.R.P.');
  // Close the settings panel (applies at once)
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
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAR1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAR1', { insideModal: true, note: 'Type QAR1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAR1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAR1"]', { insideModal: true, note: 'Click batch QAR1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAR1
  await app.press('Enter', { note: 'Select batch QAR1' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAR1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAR1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  // Line 1 DisplayAmount shows 130.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"130.00")])[1]');
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(2);
  // Barcode cell of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Enter on the empty Barcode cell of line 2 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 2 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB1
  await app.press('Enter', { note: 'Select batch QAB1' });
  await app.sleep(2);
  // Line 2 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-1', '1');
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  // Line 2 DisplayAmount shows 120.00
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]');
  // Click outside the grid
  await app.click('xpath=(//*[normalize-space()="Discount Info"])[1]');
  await app.sleep(2);
  // Line 1 salePurchaseRate shows 130.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"130.00")])[1]');
  // Line 2 DisplayAmount shows 120.00
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]');
  await app.screenshot('TC_SALE_231_batchwise');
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
  // Rates Pick from Item Master or Batch = ItemWise
  await app.select('#rateFromMasterBatchDate', 'ItemWise', { note: 'Rates Pick from Item Master or Batch = ItemWise' });
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#rateFromMasterBatchDate >> visible=true', 'ItemWise');
  // Close the settings panel (applies at once)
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
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAR1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAR1', { insideModal: true, note: 'Type QAR1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAR1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAR1"]', { insideModal: true, note: 'Click batch QAR1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAR1
  await app.press('Enter', { note: 'Select batch QAR1' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAR1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAR1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  // Click outside the grid
  await app.click('xpath=(//*[normalize-space()="Discount Info"])[1]');
  await app.sleep(2);
  // Line 1 batchLinkID shows QAR1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAR1")])[1]');
  // Line 1 DisplayAmount shows 120.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]');
  // Amount 120.00 for 1 x rate: item master M.R.P. 120, not the batch 130
  await app.assertText('Invoice Value', { note: 'Amount 120.00 for 1 x rate: item master M.R.P. 120, not the batch 130' });
  await app.screenshot('TC_SALE_231_itemwise');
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
    // Put Rates Pick back to Batchwise (QA Chemist value)
    await app.select('#rateFromMasterBatchDate', 'Batchwise', { note: 'Put Rates Pick back to Batchwise (QA Chemist value)' });
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#rateFromMasterBatchDate >> visible=true', 'Batchwise');
    // Close the settings panel (applies at once)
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
  });
});
