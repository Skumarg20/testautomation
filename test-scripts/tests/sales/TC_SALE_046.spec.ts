// TC_SALE_046: Modify Sale Challan (change batch)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-003 (Stock row 4)
//   - Group: Stock effect
//   - Manual steps: Edit Challan and change batch
//   - Needs: chemist account
//   - Sale Challan = Yes (Control Room; was No, set back to No at the end)
// Expected:
//   - Old batch stock is restored, new batch stock deducted
// Destructive: yes
// spec-hash: 77a71d3b9dc8f207
import { test, expect } from '../../lib/fixtures';

test('Modify Sale Challan (change batch) → in QA Chemist → set Sale Challan = Yes → pick QA_Item_GST12 → save → set Sale Challan = No → Old batch stock is restored, new batch stock deducted', { tag: ['@TC_SALE_046', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_046', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  // Shows Sale > Challan and Alt+C (was No)
  await app.setSetting('Sale Challan = Yes');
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
  await app.waitText('240.00');
  // Modify the challan
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]][contains(.,"240.00")])[1]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Product cell of the line
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Enter re-opens the batch window
  await app.press('Enter', { note: 'Enter re-opens the batch window' });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // In modify, QAB1 shows 100 (this challan's 2 counted back)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="100"]');
  await app.press('ArrowDown');
  // Move to QAB2
  await app.press('ArrowDown');
  // Pick batch QAB2
  await app.press('Enter', { note: 'Pick batch QAB2' });
  await app.sleep(2);
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Line now uses batch QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]', { note: 'Line now uses batch QAB2' });
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again
  await app.press('F10');
  // App confirms the update
  await app.waitText('Sale Challan Updated Successfully');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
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
  // Old batch QAB1 restored: 98 -> 100
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="100"]', { note: 'Old batch QAB1 restored: 98 -> 100' });
  // New batch QAB2 deducted: 96 -> 94
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails" and normalize-space()="94"]', { note: 'New batch QAB2 deducted: 96 -> 94' });
  await app.screenshot('TC_SALE_046');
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
  await app.press('Escape');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Put the setting back
  await app.setSetting('Sale Challan = No');
});
