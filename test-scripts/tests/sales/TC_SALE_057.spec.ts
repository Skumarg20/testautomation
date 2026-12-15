// TC_SALE_057: Stock Issue entry
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-015 (Stock row 16)
//   - Group: Stock effect
//   - Manual steps: Create direct stock issue
//   - Needs: chemist account
// Expected:
//   - Stock is reduced from item and batch
// Destructive: yes
// spec-hash: 09e9cb27f8e07b35
import { test, expect } from '../../lib/fixtures';

test('Stock Issue entry → in QA Chemist → pick QA_Item_GST12 → save → Stock is reduced from item and batch', { tag: ['@TC_SALE_057', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_057', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // QA_Item_GST12 stock before: 290
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Item_GST12") and contains(.,"290")]', { note: 'QA_Item_GST12 stock before: 290' });
  // Sale > Stock Issue (Alt+K)
  await app.press('Alt+K', { note: 'Sale > Stock Issue (Alt+K)' });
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
  // Close the next empty stock issue
  await app.press('Escape', { note: 'Close the next empty stock issue' });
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
  // Batch QAB1 100 -> 98 after issuing 2
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails" and normalize-space()="98"]', { note: 'Batch QAB1 100 -> 98 after issuing 2' });
  // Other batches unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QANE1"]]//div[@col-id="multiunitdetails" and normalize-space()="50"]');
  await app.screenshot('TC_SALE_057');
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
  // Item List stock 290 -> 288
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Item_GST12") and contains(.,"288")]', { note: 'Item List stock 290 -> 288' });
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
  // Sale > Stock Issue (the list; the + opens a new one)
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Stock Issue"]', { note: 'Sale > Stock Issue (the list; the + opens a new one)' });
  await app.waitText('Stock Issue List');
  await app.sleep(2);
  // The test stock issue (240.00) is listed
  await app.waitText('240.00', { note: 'The test stock issue (240.00) is listed' });
  // Row menu
  await app.click('xpath=(//div[@role="row" and @row-index][contains(.,"240.00")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
  // App asks to confirm
  await app.waitText('Do you want to delete');
  // Yes, delete (stock goes back)
  await app.clickText('Yes', { insideModal: true, note: 'Yes, delete (stock goes back)' });
  await app.sleep(4);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Deleting the test stock issue restores 290
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Item_GST12") and contains(.,"290")]', { note: 'Deleting the test stock issue restores 290' });
});
