// TC_SALE_055: Sell entire stock of a batch
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-013 (Stock row 14)
//   - Group: Stock effect
//   - Manual steps: Sell last quantity in batch
//   - Needs: chemist account
// Expected:
//   - Batch stock becomes zero; batch still visible with 0 qty
// Destructive: yes
// spec-hash: cdf0151d0ad878ee
import { test, expect } from '../../lib/fixtures';

test('Sell entire stock of a batch → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → save → Batch stock becomes zero; batch still visible with 0 qty', { tag: ['@TC_SALE_055', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_055', verifiedOn: '2026-11-18', createsData: true });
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
  // Remember batch QANE1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails"]', 'qane1', { note: 'Remember batch QANE1 closing quantity now (other runs change it)' });
  // Move down to batch QANE1
  await app.press('ArrowDown', { note: 'Move down to batch QANE1' });
  // Pick batch QANE1
  await app.press('Enter', { note: 'Pick batch QANE1' });
  await app.sleep(2);
  // Select the quantity cell text
  await app.press('Control+A', { target: '#txt-unitToEnteredValue-0', note: 'Select the quantity cell text' });
  // Quantity = the whole closing stock of QANE1
  await app.fill('#txt-unitToEnteredValue-0', '{ctx.qane1}', { note: 'Quantity = the whole closing stock of QANE1' });
  await app.press('Enter');
  // Line 1 batchLinkID shows QANE1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QANE1")])[1]');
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
  // Batch window of the next bill
  await app.waitText('Closing Qty.', { note: 'Batch window of the next bill' });
  await app.sleep(2);
  // QAB1 untouched
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}');
  // QANE1 (now 0) is hidden: the window shows only batches with stock
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QANE1"]', { note: 'QANE1 (now 0) is hidden: the window shows only batches with stock' });
  // Show all batches
  await app.clickText('ShowAll Batch', { insideModal: true });
  await app.sleep(3);
  // QANE1 is still listed, closing quantity 0:0 (shown in red)
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails"]', '0:0');
  await app.screenshot('TC_SALE_055');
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
  // Deleting the test bill gives QANE1 its stock back
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails"]', '{ctx.qane1}', { note: 'Deleting the test bill gives QANE1 its stock back' });
  await app.screenshot('TC_SALE_055_after');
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
