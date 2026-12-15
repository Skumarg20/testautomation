// TC_SALE_166: Duplicate barcode
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-029 (Ajay row 29)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: add barcode with multiple items
//   - Needs: any trade
//   - Settings (set in the steps, restored at the end): Barcode Required = Master wise, Barcode Duplicate allowed? = Yes
//   - Data: QA_Item_Nil and QA_Item_NoStock get barcode 88816601 in the steps
// Expected:
//   - The Select Item window opens listing all items that share the scanned barcode (here QA_Item_Nil and QA_Item_NoStock)
// Destructive: yes
// spec-hash: 01979452dc6ed0e1
import { test, expect } from '../../lib/fixtures';

test('Duplicate barcode → in QA Mobile Trade → set Barcode Required = Master wise → set Barcode Duplicate allowed? = Yes → The Select Item window opens listing all items that share the scanned…', { tag: ['@TC_SALE_166', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_166', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Item barcode field shows (was No)
  await app.setSetting('Barcode Required = Master wise');
  // Allow the same barcode on two items (was No)
  await app.setSetting('Barcode Duplicate allowed? = Yes');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+I opens the Item list
  await app.press('Alt+i', { note: 'Alt+I opens the Item list' });
  await app.waitText('QA_Item_Nil');
  await app.sleep(2);
  // Select the QA_Item_Nil row (the pencil opens the selected row)
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_Nil"]]//div[@col-id][1]', { note: 'Select the QA_Item_Nil row (the pencil opens the selected row)' });
  // Edit QA_Item_Nil
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_Nil"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // The QA_Item_Nil item is open
  await app.assertValue('#txtProduct', 'QA_Item_Nil');
  // Barcode 88816601
  await app.fill('#txtBarcode', '88816601');
  await app.assertValue('#txtBarcode', '88816601');
  // F10 Update
  await app.press('F10');
  // Back on the Item list after the update
  await app.waitText('QA_Item_NoStock');
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+I opens the Item list
  await app.press('Alt+i', { note: 'Alt+I opens the Item list' });
  await app.waitText('QA_Item_NoStock');
  await app.sleep(2);
  // Select the QA_Item_NoStock row (the pencil opens the selected row)
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_NoStock"]]//div[@col-id][1]', { note: 'Select the QA_Item_NoStock row (the pencil opens the selected row)' });
  // Edit QA_Item_NoStock
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_NoStock"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // The QA_Item_NoStock item is open
  await app.assertValue('#txtProduct', 'QA_Item_NoStock');
  // Barcode 88816601
  await app.fill('#txtBarcode', '88816601');
  await app.assertValue('#txtBarcode', '88816601');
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
  // Cursor in the Barcode cell of line 1
  await app.assertVisible('#txt-tmp_barcode-0:focus');
  // Scan barcode 88816601 (shared by two items)
  await app.fill('#txt-tmp_barcode-0', '88816601');
  await app.press('Enter');
  // Select Item window opens with the 2 items that have this barcode
  await app.waitText('Total no of items: 2', { note: 'Select Item window opens with the 2 items that have this barcode' });
  // QA_Item_Nil listed
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_Nil"]');
  // QA_Item_NoStock listed
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_NoStock"]');
  await app.screenshot('TC_SALE_166');
  // Close the item window
  await app.press('Escape');
  await app.sleep(1);
  // Close the bill without saving
  await app.closeForm();
  // Back to No (as found)
  await app.setSetting('Barcode Duplicate allowed? = No');
  // Back to No (as found)
  await app.setSetting('Barcode Required = No');
});
