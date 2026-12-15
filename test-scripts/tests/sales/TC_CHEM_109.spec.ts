// TC_CHEM_109: Rates Pick = Batchwise: two batches with different MRP/rate bill at their own batch rate
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, rates, batch, calculation, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Rates Pick from Item Master or Batch (CR 160) = Batchwise (0)
//   - Data: QA_BATCH_ITEM item-master MRP 90 / rate A 80; batch QA_B_A MRP 100 / rate A 85; batch QA_B_B MRP 110 / rate A 95
//   - Manual steps: Sale > Bill -> row 1 batch QA_B_A, row 2 batch QA_B_B
//   - KB: registry:setting:160 ('6 index (Rates from Master/Batch/Date file)', BT 5/13 = 0); procedure IMSPriceMFileList reads CR 160
// Expected:
//   - Row 1 uses QA_B_A rates (MRP 100), row 2 QA_B_B rates (MRP 110); item-master rates are not used
// Destructive: yes
// spec-hash: 5df0e7463e0736a1
import { test, expect } from '../../lib/fixtures';

test('Rates Pick = Batchwise: two batches with different MRP/rate bill at their own b… → in QA Chemist → pick QA_Item_GST12 → Row 1 uses QA_B_A rates (MRP 100), row 2 QA_B_B rates (MRP 110); item…', { tag: ['@TC_CHEM_109', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_109', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Rates Pick from Item Master or Batch = Batchwise'] });
  // Precondition: Rates Pick from Item Master or Batch = Batchwise
  await app.ensureSetting('Rates Pick from Item Master or Batch = Batchwise', { optionalEnv: true, note: 'Precondition: Rates Pick from Item Master or Batch = Batchwise' });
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
  await app.screenshot('TC_CHEM_109');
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
});
