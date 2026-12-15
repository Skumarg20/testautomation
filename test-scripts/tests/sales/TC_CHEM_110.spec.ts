// TC_CHEM_110: Rates Pick = Item Master: every batch bills at the item-master rate
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, rates, batch, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Rates Pick from Item Master or Batch = Item Master (1) (backup -> change -> restore)
//   - Data: as TC_CHEM_109
//   - KB: registry:setting:160 (base value 1 for other trades)
// Expected:
//   - Both rows bill at the item-master rate (MRP 90 / rate A 80)
// Destructive: yes
// spec-hash: 2309b47c2da0a28d
import { test, expect } from '../../lib/fixtures';

test('Rates Pick = Item Master: every batch bills at the item-master rate → in QA Chemist → pick QA_Item_GST12 → Both rows bill at the item-master rate (MRP 90 / rate A 80)', { tag: ['@TC_CHEM_110', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_110', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Rates Pick from Item Master or Batch = Item Master'] });
  // Precondition: Rates Pick from Item Master or Batch = Item Master
  await app.ensureSetting('Rates Pick from Item Master or Batch = Item Master', { optionalEnv: true, note: 'Precondition: Rates Pick from Item Master or Batch = Item Master' });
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
  // Rates Pick from Item Master or Batch = ItemWise (Item Master)
  await app.select('#rateFromMasterBatchDate', 'ItemWise', { note: 'Rates Pick from Item Master or Batch = ItemWise (Item Master)' });
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#rateFromMasterBatchDate >> visible=true', 'ItemWise');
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
  // Line 1 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]', { note: 'Line 1 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)' });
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
  // Line 2 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]', { note: 'Line 2 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)' });
  // Click outside the grid
  await app.click('xpath=(//*[normalize-space()="Discount Info"])[1]');
  await app.sleep(2);
  // Line 1 salePurchaseRate shows 120.00 (item master M.R.P. 120, not the batch rate)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"120.00")])[1]', { note: 'Line 1 salePurchaseRate shows 120.00 (item master M.R.P. 120, not the batch rate)' });
  // Line 2 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"120.00")])[1]', { note: 'Line 2 DisplayAmount shows 120.00 (item master M.R.P. 120, not the batch rate)' });
  await app.screenshot('TC_CHEM_110');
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
