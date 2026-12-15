// TC_CSAL_026: End key on the last grid row saves the bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Data: user role with Add right on Sale Bill
//   - Manual steps: Sale > Bill -> party -> one item -> focus on last row -> End
//   - KB: aggrid/keyboard-navigation.md section 3 ('End on the last row calls onProcessOutSave', needs IsAdd)
//   - Logged-in user has Add right on Sale Bill (admin); Mode of Payment Required ? = Yes in the bill panel
//   - Each run saves one cash bill (customer QA_End026)
// Expected:
//   - Save flow starts (same guards as the Save button); Home moves to the first column
// Destructive: yes
// spec-hash: 20ae5bf79d814774
import { test, expect } from '../../lib/fixtures';

test('End key on the last grid row saves the bill → in QA Grocery → pick QA_End026 → pick QA_Item_GST12 → save → Save flow starts (same guards as the Save button); Home moves to the…', { tag: ['@TC_CSAL_026', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_026', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Customer Name (mandatory)
  await app.fill('[formcontrolname="PatientName"]', 'QA_End026');
  // Store -> Product
  await app.press('Enter', { target: '[formcontrolname="tmp_StoreName"]' });
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Cursor in Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Home
  await app.press('Home', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Home moves to the first column (Product) of the row
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Back through the line
  await app.press('Enter', { target: '#txt-itemLinkID-0' });
  // MRP window of the picked item
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Cursor on the last (empty) grid row
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // End on the last row
  await app.press('End', { target: '#txt-itemLinkID-1' });
  await app.sleep(2);
  // Like F10: first stop is Bill Discount
  await app.assertVisible('[formcontrolname="billDiscountInPercent"]:focus');
  // End again
  await app.press('End', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.sleep(2);
  // Save flow starts: Mode Of Payment window (as with F10)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.screenshot('TC_CSAL_026');
  // SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Bill saved (print popup)
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
});
