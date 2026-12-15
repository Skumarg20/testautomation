// TC_SALE_224: last deal in sale-batchwise
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-201 (Ajay row 201)
//   - Group: Batch and expiry
//   - Manual steps: select last deal as batchwise->add item with multiple batches
//   - Needs: chemist account
//   - Setting (Sale bill > Settings > Basic Setting): Last Deal in Sale = ItemWise (QA Chemist value); the steps switch it to Batchwise on the open bill and back to ItemWise
//   - Data: the steps save their own cash bill (QA_Item_GST12 batch QAB2, qty 3, amount 360.00) and delete it at the end
// Expected:
//   - With Last Deal in Sale = Batchwise, selecting batch QAB2 shows the Last Deal rows of that batch, including the bill just made (bill number, batch QAB2)
//   - Selecting another batch (QAB1) shows only QAB1 deals; the QAB2 bill is not listed
// Destructive: yes
// spec-hash: a42cde75c013e6d8
import { test, expect } from '../../lib/fixtures';

test('last deal in sale-batchwise → in QA Chemist → pick QA_Item_GST12 → save → With Last Deal in Sale = Batchwise, selecting batch QAB2 shows the La…', { tag: ['@TC_SALE_224', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_224', verifiedOn: '2026-11-19', createsData: true });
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
  // Remember this bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  await app.sleep(1);
  // Patient Name (required for a cash bill)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  // Patient list loaded
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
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
  // Type QAB2 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB2', { insideModal: true, note: 'Type QAB2 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB2 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB2"]', { insideModal: true, note: 'Click batch QAB2 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB2
  await app.press('Enter', { note: 'Select batch QAB2' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]');
  // Quantity 3
  await app.press('3', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '3');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(1);
  // Line 1 DisplayAmount shows 360.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"360.00")])[1]');
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(3);
  // Close the print popup
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Settings (gear icon)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Basic Setting tab
  await app.click('xpath=(//tabs//ul/li)[1]');
  await app.sleep(2);
  // Last Deal in Sale = Batchwise (applies to the open bill at once)
  await app.select('#lastDealInSale', 'Batchwise');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#lastDealInSale >> visible=true', 'Batchwise');
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Back to the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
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
  // Type QAB2 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB2', { insideModal: true, note: 'Type QAB2 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB2 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB2"]', { insideModal: true, note: 'Click batch QAB2 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB2
  await app.press('Enter', { note: 'Select batch QAB2' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]');
  await app.sleep(2);
  // Last Deal shows the test bill {ctx.billno} with batch QAB2
  await app.assertVisible('xpath=//table[.//th[normalize-space()="S.Rate"]]//tr[contains(.,"{ctx.billno}")][contains(.,"QAB2")]', { note: 'Last Deal shows the test bill {ctx.billno} with batch QAB2' });
  await app.screenshot('TC_SALE_224_qab2');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter');
  await app.sleep(1);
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
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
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
  await app.sleep(2);
  // Last Deal lists earlier deals of batch QAB1
  await app.assertVisible('xpath=//table[.//th[normalize-space()="S.Rate"]]//tr[contains(.,"QAB1")]', { note: 'Last Deal lists earlier deals of batch QAB1' });
  // Batchwise: no Last Deal row of batch QAB2 (the test bill) while QAB1 is selected
  await app.assertNotVisible('xpath=//table[.//th[normalize-space()="S.Rate"]]//tr[contains(.,"QAB2")]', { note: 'Batchwise: no Last Deal row of batch QAB2 (the test bill) while QAB1 is selected' });
  await app.screenshot('TC_SALE_224_qab1');
  await app.cleanup(async () => {
    // Close the batch window
    await app.press('Escape', { note: 'Close the batch window' });
    // Bill Settings (gear icon)
    await app.click('#aControlRoomSetting');
    await app.sleep(3);
    // Basic Setting tab
    await app.click('xpath=(//tabs//ul/li)[1]');
    await app.sleep(2);
    // Put Last Deal in Sale back to ItemWise (QA Chemist value)
    await app.select('#lastDealInSale', 'ItemWise');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#lastDealInSale >> visible=true', 'ItemWise');
    // Close the settings panel
    await app.press('Escape');
    await app.sleep(3);
  });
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
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Only if a bill was open: Yes, leave it
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Sale Bill List (Alt+M)
    await app.press('Alt+M');
    await app.waitText('GST Invoice List');
    await app.sleep(3);
    // Move the mouse off the side menu
    await app.hover('xpath=//button[contains(normalize-space(),"Bulk Action")]');
    await app.sleep(1);
    // Select the test bill by its distinct amount 360.00
    await app.click('xpath=(//div[@role="row" and @row-index]//div[@col-id][contains(normalize-space(.),"360.00")])[1]', { note: 'Select the test bill by its distinct amount 360.00' });
    await app.sleep(2);
    // Enter opens the selected bill
    await app.press('Enter');
    await app.waitText('Bill Details');
    await app.sleep(4);
    // Safety: the opened bill is the test bill (invoice value 360.00)
    await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"360.00")]');
    // Delete
    await app.click('xpath=//button[contains(@class,"default-btn") and contains(normalize-space(),"Delete")]');
    // App asks to confirm the delete
    await app.waitText('Do you want to delete');
    // Yes: delete the test bill
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Back to the dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
