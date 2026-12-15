// TC_CSAL_061: Cursor wait on Additional Ledgers = Wait on Tab - Tab opens the other charges row, Spacebar lists expenses
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, charges, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Cursor wait on Additional Ledgers in Billing = Wait on Tab
//   - Manual steps: Sale > Bill -> item -> Tab -> Spacebar on the other head -> Freight -> 10%
//   - KB: careportal:296774, careportal:303336 (Challan), careportal:302836 (Order)
// Expected:
//   - Tab moves the cursor to the other head; Spacebar opens 'Select Expense'; Freight 10% is added and the total increases
// spec-hash: fa915c216119720a
import { test, expect } from '../../lib/fixtures';

test('Cursor wait on Additional Ledgers = Wait on Tab - Tab opens the other charges r… → in QA Automobile → open Sale Bill → Tab moves the cursor to the other head; Spacebar opens \'Select Expens…', { tag: ['@TC_CSAL_061', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_061', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Cursor wait on Additional Ledgers in Billing = Wait on Tab'] });
  // Precondition: Cursor wait on Additional Ledgers in Billing = Wait on Tab
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = Wait on Tab', { optionalEnv: true });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Cursor wait on Additional Ledgers in Billing = Wait on Tab
  await app.assertValue('#txtcursorwaitonadditionaledger', 'Wait on Tab');
  await app.press('Escape');
  await app.sleep(2);
  // Back to the first line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value 100
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Tab: cursor goes to the other head row
  await app.press('Tab');
  await app.sleep(2);
  // Spacebar opens Select Expense
  await app.press('Space', { note: 'Spacebar opens Select Expense' });
  await app.waitText('Select Expense');
  // Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"Freight - Inward")]', { insideModal: true });
  await app.sleep(1);
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(3);
  // Freight 10%
  await app.fill('#txt-percentage-2', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(3);
  // Total rises to 110.00 (100 + 10% freight)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"110.00")]');
  await app.screenshot('TC_CSAL_061_8808');
  // Leave the bill (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: close without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
