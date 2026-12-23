// TC_SALE_221: Expired batch with allowed setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-070 (Ajay row 70)
//   - Group: Batch and expiry
//   - Manual steps: Configure expired batch allowance → select expired batch
//   - Needs: chemist account
//   - Setting (Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure): Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate (QA Chemist value); the steps switch it to Ask, then Ban, then back to Indicate
//   - Data: batch QAEXP1 of QA_Item_GST12 expired 10-2026
// Expected:
//   - Whatever 'Allow Rate/ZERO Rate or Ban/Indicate for Expired Items' is set to (Ask, Ban; Indicate in TC_SALE_218), the expired batch is shown in red with status EXP and selecting it shows 'QAEXP1 Expired!'; the batch is not taken on the bill line
// Destructive: yes
// spec-hash: 0b9d749f82763422
import { test, expect } from '../../lib/fixtures';

test('Expired batch with allowed setting → in QA Chemist → save → pick QA_Item_GST12 → Whatever \'Allow Rate/ZERO Rate or Ban/Indicate for Expired Items\' is…', { tag: ['@TC_SALE_221', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_221', verifiedOn: '2026-11-19', createsData: true });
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
  // Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Ask
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Ask');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Ask');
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
  // Batch QAEXP1 (expiry 10-2026) is marked EXP in red
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAEXP1"]][contains(.,"10-2026")][contains(.,"EXP")]', { note: 'Batch QAEXP1 (expiry 10-2026) is marked EXP in red' });
  // Type QAEXP1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAEXP1', { insideModal: true, note: 'Type QAEXP1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAEXP1"]', { insideModal: true, note: 'Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Try to select the expired batch QAEXP1
  await app.press('Enter', { note: 'Try to select the expired batch QAEXP1' });
  // Warning: QAEXP1 Expired!
  await app.waitText('QAEXP1 Expired!');
  await app.sleep(2);
  // The batch window stays open: the expired batch is not taken
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'The batch window stays open: the expired batch is not taken' });
  await app.screenshot('TC_SALE_221_ask');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // The bill line has no QAEXP1 batch
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAEXP1")]', { note: 'The bill line has no QAEXP1 batch' });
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
  // Current value Ask
  await app.assertValue('#allowRateZERORateorBanIndicateforExpiredItems', 'Ask');
  // Expired Items = Ban
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Ban');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Ban');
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
  // Batch QAEXP1 (expiry 10-2026) is marked EXP in red
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAEXP1"]][contains(.,"10-2026")][contains(.,"EXP")]', { note: 'Batch QAEXP1 (expiry 10-2026) is marked EXP in red' });
  // Type QAEXP1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAEXP1', { insideModal: true, note: 'Type QAEXP1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAEXP1"]', { insideModal: true, note: 'Click batch QAEXP1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Try to select the expired batch QAEXP1
  await app.press('Enter', { note: 'Try to select the expired batch QAEXP1' });
  // Warning: QAEXP1 Expired!
  await app.waitText('QAEXP1 Expired!');
  await app.sleep(2);
  // The batch window stays open: the expired batch is not taken
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'The batch window stays open: the expired batch is not taken' });
  await app.screenshot('TC_SALE_221_ban');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // The bill line has no QAEXP1 batch
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAEXP1")]', { note: 'The bill line has no QAEXP1 batch' });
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
    // Put Expired Items back to Indicate (QA Chemist value)
    await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Indicate');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Indicate');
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
  });
});
