// TC_CSAL_033: Ctrl+B switches the sale bill to fast barcode scanning
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, barcode, passed
// Preconditions:
//   - Settings: Barcode Management = Yes; item with barcode
//   - Manual steps: Sale > Bill -> party -> Ctrl+B -> scan/type the barcode
//   - KB: careportal:304692 (Fast Scanning Ctrl+B)
//   - Settings (set in the steps, restored at the end): Barcode Required = Master wise, Barcode Management = Yes
//   - Data: QA_Item_GST18 gets barcode 88803301 in the steps
// Expected:
//   - Ctrl+B opens the Search BarCode box; the scanned item is added to the bill without opening the item list; the cursor then waits in Quantity (Cursor wait on = All)
// Destructive: yes
// spec-hash: 2a5ae6ce7fa51a31
import { test, expect } from '../../lib/fixtures';

test('Ctrl+B switches the sale bill to fast barcode scanning → in QA Mobile Trade → set Barcode Required = Master wise → Ctrl+B opens the Search BarCode box; the scanned item is added to the…', { tag: ['@TC_CSAL_033', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_033', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Barcode Management = Yes'] });
  // Precondition: Barcode Management = Yes
  await app.ensureSetting('Barcode Management = Yes', { optionalEnv: true });
  // Item barcode field shows (was No)
  await app.setSetting('Barcode Required = Master wise');
  // Barcode Management on (was No)
  await app.setSetting('Barcode Management = Yes');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+I opens the Item list
  await app.press('Alt+i', { note: 'Alt+I opens the Item list' });
  await app.waitText('QA_Item_GST18');
  await app.sleep(2);
  // Select the QA_Item_GST18 row (the pencil opens the selected row)
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_GST18"]]//div[@col-id][1]', { note: 'Select the QA_Item_GST18 row (the pencil opens the selected row)' });
  // Edit QA_Item_GST18
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_GST18"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // The QA_Item_GST18 item is open
  await app.assertValue('#txtProduct', 'QA_Item_GST18');
  // Barcode 88803301
  await app.fill('#txtBarcode', '88803301');
  await app.assertValue('#txtBarcode', '88803301');
  // F10 Update
  await app.press('F10');
  // Back on the Item list after the update
  await app.waitText('QA_Item_NoStock');
  await app.sleep(2);
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Ctrl+B: Fast Scanning
  await app.press('Control+b');
  // Search Barcode window opens
  await app.waitText('Search Barcode');
  await app.screenshot('TC_CSAL_033_popup');
  // Cursor in the Search BarCode box
  await app.assertVisible('#txtBarcode:focus');
  // Scan barcode 88803301 (QA_Item_GST18)
  await app.fill('#txtBarcode', '88803301');
  await app.press('Enter');
  await app.sleep(2.5);
  // The item list did not open
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(normalize-space(.),"Total no of items")]');
  // Line 1 is QA_Item_GST18
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST18")]');
  // Barcode column shows the scanned code
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode" and contains(.,"88803301")]');
  // Cursor waits in Quantity of the added line (Cursor wait on = All; only All/Quantity offered)
  await app.assertVisible('#txt-quantity-0:focus');
  // Quantity is not pre-filled with 1 here
  await app.assertValue('#txt-quantity-0', '0.00');
  await app.screenshot('TC_CSAL_033');
  await app.press('Escape');
  await app.sleep(1);
  // Esc again: Stop Scanning
  await app.press('Escape');
  await app.sleep(1);
  // Close the bill without saving
  await app.closeForm();
  // Back to the dashboard (unsaved bill dropped)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Back to No (as found)
  await app.setSetting('Barcode Management = No');
  // Back to No (as found)
  await app.setSetting('Barcode Required = No');
});
