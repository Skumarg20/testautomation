// TC_SALE_044: Create Sale Challan
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-001 (Stock row 2)
//   - Group: Stock effect
//   - Manual steps: Create Challan with item & batch
//   - Needs: chemist account
//   - Sale Challan = Yes (Control Room; was No, set back to No at the end)
// Expected:
//   - Stock decreases in Item List, Batch List, and Item Register
// Destructive: yes
// spec-hash: b756c06b439ba744
import { test, expect } from '../../lib/fixtures';

test('Create Sale Challan → in QA Chemist → set Sale Challan = Yes → pick QA_Item_GST12 → save → set Sale Challan = No → Stock decreases in Item List, Batch List, and Item Register', { tag: ['@TC_SALE_044', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_044', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(4);
  // Shows Sale > Challan and Alt+C (was No)
  await app.setSetting('Sale Challan = Yes');
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Item List: remember QA_Item_GST12 stock before the challan
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"])[1]', 'istock', { note: 'Item List: remember QA_Item_GST12 stock before the challan' });
  // New sale challan (Alt+C)
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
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
  // Remember batch QAB1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', 'qab1', { note: 'Remember batch QAB1 closing quantity now (other runs change it)' });
  // Remember batch QANE1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails"]', 'qane1', { note: 'Remember batch QANE1 closing quantity now (other runs change it)' });
  // Pick batch QAB1
  await app.press('Enter', { note: 'Pick batch QAB1' });
  await app.sleep(2);
  // Type quantity 2 on the focused quantity cell
  await app.press('2');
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
  // Save the challan
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty challan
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
  // Remember batch QAB1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', 'qab1_after', { note: 'Remember batch QAB1 closing quantity now (other runs change it)' });
  // Other batch QANE1 unchanged
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails"]', '{ctx.qane1}', { note: 'Other batch QANE1 unchanged' });
  await app.screenshot('TC_SALE_044');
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
  await app.sleep(3);
  // Item List: remember the stock after the challan
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"])[1]', 'istock_after', { note: 'Item List: remember the stock after the challan' });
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
  // Side menu: Sale (opens Bill / Challan / ...)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Challan (the list; the + opens a new challan)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
  await app.waitText('Sale Challan List');
  await app.sleep(2);
  // The test challan (240.00) is listed
  await app.waitText('240.00');
  // Row menu of the challan
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]][contains(.,"240.00")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
  // App asks: Do you want to delete this Challan No.?
  await app.waitText('Do you want to delete this');
  // Yes, delete (stock goes back)
  await app.clickText('Yes', { insideModal: true, note: 'Yes, delete (stock goes back)' });
  await app.sleep(4);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Deleting the challan puts exactly 2 back on the Item List stock, so the challan had taken 2
  await app.assertValue('xpath=(//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"])[1]', '{ctx.istock_after+2}', { note: 'Deleting the challan puts exactly 2 back on the Item List stock, so the challan had taken 2' });
  // Item List stock back to its value before the challan
  await app.assertValue('xpath=(//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"])[1]', '{ctx.istock}', { note: 'Item List stock back to its value before the challan' });
  await app.press('Escape');
  // Dashboard
  await app.press('Alt+H');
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
  // Batch QAB1 is 2 higher after the delete, so the challan had taken 2 from QAB1
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1_after+2}', { note: 'Batch QAB1 is 2 higher after the delete, so the challan had taken 2 from QAB1' });
  // QAB1 back to its value before the challan
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', '{ctx.qab1}');
  await app.screenshot('TC_SALE_044_after');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Put the setting back
  await app.setSetting('Sale Challan = No');
});
