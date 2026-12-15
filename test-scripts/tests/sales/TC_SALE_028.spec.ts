// TC_SALE_028: Modify saved bill batch
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-112 (Ajay row 112)
//   - Group: Stock effect
//   - Manual steps: Reopen bill → change batch
//   - Needs: chemist account
// Expected:
//   - Stock should reverse old batch and deduct new batch correctly
// Destructive: yes
// spec-hash: 188b26bf63df6918
import { test, expect } from '../../lib/fixtures';

test('Modify saved bill batch → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → save → Stock should reverse old batch and deduct new batch correctly', { tag: ['@TC_SALE_028', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_028', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Remember this bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12 (the list can open empty right after a save)
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter picks the found QA_Item_GST12
  await app.press('Enter');
  // The batch window opens with each batch and its closing quantity
  await app.waitText('Closing Qty.', { note: 'The batch window opens with each batch and its closing quantity' });
  await app.sleep(2);
  // Remember batch QAB1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', 'qab1', { note: 'Remember batch QAB1 closing quantity now (other runs change it)' });
  // Remember batch QAB2 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', 'qab2', { note: 'Remember batch QAB2 closing quantity now (other runs change it)' });
  // Pick batch QAB1
  await app.press('Enter', { note: 'Pick batch QAB1' });
  await app.sleep(2);
  // Type quantity 4 on the focused quantity cell
  await app.press('4');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(1);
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
  // The Print popup may show (not always); the next click closes it
  await app.sleep(3);
  // Click the new bill Date (closes the Print popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(2);
  // Sale Bill List (Alt+M)
  await app.press('Alt+M');
  // App asks before leaving the new empty bill
  await app.waitText('Transaction data will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // The test bill is listed (today)
  await app.waitText('{ctx.billno}');
  // Select the test bill by its number
  await app.clickText('{ctx.billno}', { note: 'Select the test bill by its number' });
  await app.sleep(2);
  // Enter opens the selected bill
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(4);
  // Safety: the opened bill is the test bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno}');
  // F3 Modify
  await app.click('xpath=//button[contains(normalize-space(),"Modify")]');
  await app.sleep(4);
  // Product cell of the line
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Enter re-opens the batch window
  await app.press('Enter', { note: 'Enter re-opens the batch window' });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // In modify, QAB1 shows its pre-sale stock (this bill's 4 counted back)
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}', { note: 'In modify, QAB1 shows its pre-sale stock (this bill\'s 4 counted back)' });
  await app.press('ArrowDown');
  // Move to QAB2
  await app.press('ArrowDown');
  // Pick batch QAB2
  await app.press('Enter', { note: 'Pick batch QAB2' });
  await app.sleep(2);
  // Quantity 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1);
  // Line now uses batch QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]', { note: 'Line now uses batch QAB2' });
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment (amount unchanged 480)
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms: Sale Bill Updated Successfully
  await app.waitText('Updated Successfully');
  await app.sleep(3);
  // Close the print popup if shown
  await app.press('Escape');
  await app.sleep(3);
  // New sale bill (Alt+N), only to look at the batch stock
  await app.press('Alt+N', { note: 'New sale bill (Alt+N), only to look at the batch stock' });
  await app.sleep(4);
  // Click the bill Date of the new bill
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date
  await app.press('Enter');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12 (the list can open empty right after a save)
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter picks the found QA_Item_GST12
  await app.press('Enter');
  // Batch window shows the current batch stock
  await app.waitText('Closing Qty.', { note: 'Batch window shows the current batch stock' });
  await app.sleep(2);
  // Old batch QAB1 back to its pre-sale stock
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}', { note: 'Old batch QAB1 back to its pre-sale stock' });
  // Remember batch QAB2 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', 'qab2_after', { note: 'Remember batch QAB2 closing quantity now (other runs change it)' });
  await app.screenshot('TC_SALE_028');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // Clear the line
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  // App asks: exit this voucher without saving?
  await app.waitText('without saving');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
  // Sale Bill List (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // The test bill is listed (today)
  await app.waitText('{ctx.billno}');
  // Select the test bill by its number
  await app.clickText('{ctx.billno}', { note: 'Select the test bill by its number' });
  await app.sleep(2);
  // Enter opens the selected bill
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(4);
  // Safety: the opened bill is the test bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno}');
  // Delete
  await app.click('xpath=//button[contains(@class,"default-btn") and contains(normalize-space(),"Delete")]');
  // App asks to confirm the delete
  await app.waitText('Do you want to delete');
  // The confirmation names the test bill number
  await app.assertText('{ctx.billno}');
  // Yes: delete the test bill so the stock goes back
  await app.clickText('Yes', { insideModal: true, note: 'Yes: delete the test bill so the stock goes back' });
  await app.sleep(4);
  // New sale bill (Alt+N), only to look at the batch stock
  await app.press('Alt+N', { note: 'New sale bill (Alt+N), only to look at the batch stock' });
  await app.sleep(4);
  // Click the bill Date of the new bill
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date
  await app.press('Enter');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12 (the list can open empty right after a save)
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter picks the found QA_Item_GST12
  await app.press('Enter');
  // Batch window shows the current batch stock
  await app.waitText('Closing Qty.', { note: 'Batch window shows the current batch stock' });
  await app.sleep(2);
  // Deleting the bill puts 4 back on QAB2, so the modified bill had taken 4 from QAB2
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', '{ctx.qab2_after+4}');
  // QAB2 back to its pre-sale stock
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', '{ctx.qab2}', { note: 'QAB2 back to its pre-sale stock' });
  await app.screenshot('TC_SALE_028_after');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // Clear the line
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  // App asks: exit this voucher without saving?
  await app.waitText('without saving');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
});
