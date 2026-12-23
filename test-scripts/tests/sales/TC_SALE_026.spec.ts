// TC_SALE_026: Batch-wise stock deduction
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-069 (Ajay row 69)
//   - Group: Stock effect
//   - Manual steps: Create bill with specific batch
//   - Needs: chemist account
// Expected:
//   - Stock should deduct from selected batch only
// Destructive: yes
// spec-hash: d4c55b4bb62c243d
import { test, expect } from '../../lib/fixtures';

test('Batch-wise stock deduction → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → save → Stock should deduct from selected batch only', { tag: ['@TC_SALE_026', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_026', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 from the item list
  await app.clickText('QA_Item_GST12', { insideModal: true, note: 'Pick QA_Item_GST12 from the item list' });
  // The batch window opens with each batch and its closing quantity
  await app.waitText('Closing Qty.', { note: 'The batch window opens with each batch and its closing quantity' });
  await app.sleep(2);
  // Move down to batch QANE1
  await app.press('ArrowDown', { note: 'Move down to batch QANE1' });
  // Pick batch QANE1
  await app.press('Enter', { note: 'Pick batch QANE1' });
  await app.sleep(2);
  // Quantity 7
  await app.fill('#txt-unitToEnteredValue-0', '7');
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
  // Print popup (preview/print choice) appears
  await app.assertText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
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
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 from the item list
  await app.clickText('QA_Item_GST12', { insideModal: true, note: 'Pick QA_Item_GST12 from the item list' });
  // Batch window of the next bill shows the stock after the save
  await app.waitText('Closing Qty.', { note: 'Batch window of the next bill shows the stock after the save' });
  await app.sleep(2);
  // Selected batch QANE1 went from 50 to 43 (7 sold)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails" and normalize-space()="43"]', { note: 'Selected batch QANE1 went from 50 to 43 (7 sold)' });
  // Batch QAB1 not touched (still 100)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="100"]', { note: 'Batch QAB1 not touched (still 100)' });
  await app.screenshot('TC_SALE_026');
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
  // Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // The test bill (840.00) is listed
  await app.waitText('840.00');
  // Open the row menu (three dots)
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"840.00")]//button[contains(@class,"mksBtn")])[3]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"840.00")]//a[contains(@class,"dropdown-item") and normalize-space()="Delete"])[1]');
  // App asks to confirm the delete
  await app.waitText('Do you want to delete');
  // Yes: delete the test bill so the batch stock goes back
  await app.clickText('Yes', { insideModal: true, note: 'Yes: delete the test bill so the batch stock goes back' });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Test bill removed from the list
  await app.assertNoText('840.00');
});
