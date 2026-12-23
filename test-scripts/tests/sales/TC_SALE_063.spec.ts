// TC_SALE_063: Batch-wise movement check
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-021 (Stock row 22)
//   - Group: Stock effect
//   - Manual steps: Perform sale/return on batch
//   - Needs: chemist account
//   - Sale Return = Yes (Control Room; was No, set back to No at the end)
// Expected:
//   - Check Batch List stock change accurately
// Destructive: yes
// spec-hash: 96ffbf3d04fe8626
import { test, expect } from '../../lib/fixtures';

test('Batch-wise movement check → in QA Chemist → set Sale Return = Yes → open Sale Bill → pick QA_Item_GST12 → save → set Sale Return = No → Check Batch List stock change accurately', { tag: ['@TC_SALE_063', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_063', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  // Shows Sale > Return (was No)
  await app.setSetting('Sale Return = Yes');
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
  // Search QA_Item_GST12 (the list can open empty right after a save)
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter picks the found QA_Item_GST12
  await app.press('Enter');
  // The batch window opens with each batch and its closing quantity
  await app.waitText('Closing Qty.', { note: 'The batch window opens with each batch and its closing quantity' });
  await app.sleep(2);
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Pick batch QAB3
  await app.press('Enter', { note: 'Pick batch QAB3' });
  await app.sleep(2);
  // Type quantity 2 on the focused quantity cell
  await app.press('2');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]');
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
  // Sale of 2: batch QAB3 44 -> 42
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB3"]]//div[@col-id="multiunitdetails" and normalize-space()="42"]', { note: 'Sale of 2: batch QAB3 44 -> 42' });
  // Other batches unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="100"]');
  await app.screenshot('TC_SALE_063_sale');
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
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale, so the next click always opens it)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Return + (new Sale Return Credit Note)
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Cr. Note');
  await app.sleep(3);
  // Accept today's date: party Cash Account, the Bill Details popup opens
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  // Close Bill Details (return without a bill reference)
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close") or normalize-space()="×"]', { insideModal: true });
  await app.sleep(2);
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
  // The batch window opens with each batch and its closing quantity
  await app.waitText('Closing Qty.', { note: 'The batch window opens with each batch and its closing quantity' });
  await app.sleep(2);
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Pick batch QAB3
  await app.press('Enter', { note: 'Pick batch QAB3' });
  await app.sleep(2);
  // Type quantity 2 on the focused quantity cell
  await app.press('2');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]');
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
  // Save again: Mode Of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment (240.00 paid back)
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms: Sale Return Credit Note saved
  await app.waitText('Saved Successfully');
  await app.sleep(3);
  // Close the print popup
  await app.press('Escape');
  await app.sleep(3);
  // Close the next empty return (back to the dashboard)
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(2);
  // Return of 2 on the same batch: QAB3 42 -> 44
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB3"]]//div[@col-id="multiunitdetails" and normalize-space()="44"]', { note: 'Return of 2 on the same batch: QAB3 42 -> 44' });
  // Other batches unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="100"]');
  await app.screenshot('TC_SALE_063_return');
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
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale, so the next click always opens it)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Return (the list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Return"]');
  // The test return (240.00) is listed
  await app.waitText('240.00');
  await app.sleep(2);
  // Row menu
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"240.00")]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))])[1]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
  // App asks to confirm
  await app.waitText('Do you want to delete');
  // Yes, delete the test return
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  // Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // The test sale bill (240.00) is listed
  await app.waitText('240.00');
  // Open the row menu (three dots)
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"240.00")]//button[contains(@class,"mksBtn")])[3]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"240.00")]//a[contains(@class,"dropdown-item") and normalize-space()="Delete"])[1]');
  // App asks to confirm the delete
  await app.waitText('Do you want to delete');
  // Yes: delete the test bill so the batch stock goes back
  await app.clickText('Yes', { insideModal: true, note: 'Yes: delete the test bill so the batch stock goes back' });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Test bill removed from the list
  await app.assertNoText('240.00');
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(2);
  // Test bill and return deleted: QAB3 back to 44
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB3"]]//div[@col-id="multiunitdetails" and normalize-space()="44"]');
  await app.screenshot('TC_SALE_063_after');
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
  await app.press('Alt+H');
  await app.sleep(4);
  // Put the setting back
  await app.setSetting('Sale Return = No');
});
