// TC_SALE_226: Modify Sale Bill (change batch)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-007 (Stock row 8)
//   - Group: Batch and expiry
//   - Manual steps: Edit bill, switch to another batch
//   - Needs: chemist account
//   - Data: the steps save their own cash bill (QA_Item_GST12 batch QAB1, qty 4, amount 480.00), modify it and delete it at the end
// Expected:
//   - After modifying a saved bill and switching its line from batch QAB1 to QAB2 (same quantity 4), the old batch QAB1 gets its stock back and the new batch QAB2 is reduced by 4
// Destructive: yes
// spec-hash: 19ac2b7c92750fca
import { test, expect } from '../../lib/fixtures';

test('Modify Sale Bill (change batch) → in QA Chemist → pick QA_Item_GST12 → save → After modifying a saved bill and switching its line from batch QAB1 t…', { tag: ['@TC_SALE_226', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_226', verifiedOn: '2026-11-20', createsData: true });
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
  // Remember batch QAB1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', 'qab1', { note: 'Remember batch QAB1 closing quantity now (other runs change it)' });
  // Remember batch QAB2 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', 'qab2', { note: 'Remember batch QAB2 closing quantity now (other runs change it)' });
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB1
  await app.press('Enter', { note: 'Select batch QAB1' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 4
  await app.press('4', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(1);
  // Line 1 DisplayAmount shows 480.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"480.00")])[1]');
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment is open
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(2);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(3);
  // Close the print popup
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Esc Close the next (empty) bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(3);
  // Only if the app asks: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Sale Bill List (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // The test bill is listed (today)
  await app.waitText('{ctx.billno}');
  // Move the mouse off the side menu (it expands on hover and covers the bill number column)
  await app.hover('xpath=//button[contains(normalize-space(),"Bulk Action")]');
  await app.sleep(1);
  // Select the test bill by its number
  await app.clickText('{ctx.billno}', { note: 'Select the test bill by its number' });
  await app.sleep(2);
  // Enter opens the selected bill
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(4);
  // Safety: the opened bill is the test bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno}');
  // F3 Modify the test bill
  await app.press('F3');
  await app.sleep(5);
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Click the Batch cell of line 1: the batch window opens
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]', { note: 'Click the Batch cell of line 1: the batch window opens' });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // In modify mode QAB1 shows its stock with this bill's 4 added back
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}', { note: 'In modify mode QAB1 shows its stock with this bill\'s 4 added back' });
  // Type QAB2 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB2', { insideModal: true, note: 'Type QAB2 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB2 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB2"]', { insideModal: true, note: 'Click batch QAB2 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Switch the line to batch QAB2
  await app.press('Enter', { note: 'Switch the line to batch QAB2' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]');
  // Keep quantity 4
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(1);
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment is open
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(2);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms
  await app.waitText('Updated');
  await app.sleep(3);
  // Close the print popup
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Esc Close if a bill is still open after the update
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(2);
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
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Old batch QAB1 restored: back to its quantity before the bill
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}', { note: 'Old batch QAB1 restored: back to its quantity before the bill' });
  // New batch QAB2 deducted by 4
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', '{ctx.qab2-4}', { note: 'New batch QAB2 deducted by 4' });
  await app.screenshot('TC_SALE_226');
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
    // Select the test bill by its distinct amount 480.00
    await app.click('xpath=(//div[@role="row" and @row-index]//div[@col-id][contains(normalize-space(.),"480.00")])[1]', { note: 'Select the test bill by its distinct amount 480.00' });
    await app.sleep(2);
    // Enter opens the selected bill
    await app.press('Enter');
    await app.waitText('Bill Details');
    await app.sleep(4);
    // Safety: the opened bill is the test bill (invoice value 480.00)
    await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"480.00")]');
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
