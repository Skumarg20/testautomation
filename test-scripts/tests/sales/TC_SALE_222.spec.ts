// TC_SALE_222: Near-expiry batch
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-071 (Ajay row 71)
//   - Group: Batch and expiry
//   - Manual steps: Select batch nearing expiry
//   - Needs: chemist account
//   - Setting (Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure): Near By On Sale & Purchase Bill Setting = Indicate (QA Chemist value), Calculate Near Expiry Days = 90; the steps switch it to Ban and back
//   - Data: batch QANE1 of QA_Item_GST12 expires 12-2026 (within 90 days)
// Expected:
//   - Near By = Indicate: the near-expiry batch is marked NE (pink) in the batch window and can be selected
//   - Near By = Ban: selecting the near-expiry batch shows the warning 'Near Expiry => Expired On :<month>' and the batch is not taken
// Known issue: yes
// Destructive: yes
// spec-hash: 4f97c32bd5219453
import { test, expect } from '../../lib/fixtures';

test('Near-expiry batch → in QA Chemist → pick QA_Item_GST12 → save → Near By = Indicate: the near-expiry batch is marked NE (pink) in the…', { tag: ['@TC_SALE_222', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_222', verifiedOn: '2026-11-19', createsData: true });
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
  // QANE1 (expiry 12-2026, within 90 days) is marked NE (near expiry) in pink
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]][contains(.,"12-2026")][contains(.,"NE")]');
  // QAB1 (12-2028) has no NE mark
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]][not(contains(.,"NE"))]');
  await app.screenshot('TC_SALE_222_indicate');
  // Type QANE1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QANE1', { insideModal: true, note: 'Type QANE1 in the batch window search' });
  await app.sleep(2);
  // Select QANE1
  await app.press('Enter', { note: 'Select QANE1' });
  await app.sleep(2);
  // With Near By = Indicate the batch is only marked and can be selected
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'With Near By = Indicate the batch is only marked and can be selected' });
  // Line 1 batchLinkID shows QANE1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QANE1")])[1]');
  // Line 1 expiryDate shows 12-2026
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate" and contains(.,"12-2026")])[1]');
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
  // Current value Indicate
  await app.assertValue('#nearExpiredItemsonBilling', 'Indicate');
  // Near By On Sale & Purchase Bill Setting = Ban
  await app.select('#nearExpiredItemsonBilling', 'Ban');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#nearExpiredItemsonBilling >> visible=true', 'Ban');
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
  // Type QANE1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QANE1', { insideModal: true, note: 'Type QANE1 in the batch window search' });
  await app.sleep(2);
  // Try to select QANE1
  await app.press('Enter', { note: 'Try to select QANE1' });
  // Warning: Near Expiry => Expired On :Dec 2026
  await app.waitText('Near Expiry => Expired On');
  await app.sleep(1);
  await app.screenshot('TC_SALE_222_ban');
  // With Near By = Ban, QANE1 is not put on the line
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QANE1")]');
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
    // Put Near By back to Indicate (QA Chemist value)
    await app.select('#nearExpiredItemsonBilling', 'Indicate');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#nearExpiredItemsonBilling >> visible=true', 'Indicate');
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
