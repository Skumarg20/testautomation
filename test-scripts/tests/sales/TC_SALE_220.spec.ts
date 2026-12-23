// TC_SALE_220: Different batch same item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-067 (Ajay row 67)
//   - Group: Batch and expiry
//   - Manual steps: Add same item with two batches
//   - Needs: chemist account
// Expected:
//   - Both batches should appear with correct quantities/rates
// spec-hash: 31e64532390f6d5c
import { test, expect } from '../../lib/fixtures';

test('Different batch same item → in QA Chemist → pick QA_Item_GST12 → Both batches should appear with correct quantities/rates', { tag: ['@TC_SALE_220', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_220', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB1
  await app.press('Enter', { note: 'Select batch QAB1' });
  await app.sleep(2);
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 2
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(3);
  // Barcode cell of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Enter on the empty Barcode cell of line 2 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 2 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAB2 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB2', { insideModal: true, note: 'Type QAB2 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB2 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB2"]', { insideModal: true, note: 'Click batch QAB2 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Select batch QAB2
  await app.press('Enter', { note: 'Select batch QAB2' });
  await app.sleep(2);
  // Line 2 batchLinkID shows QAB2
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]');
  // Quantity 3
  await app.press('3', { target: '#txt-unitToEnteredValue-1' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-1', '3');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(3);
  // Click outside the grid so the last cell stops editing
  await app.click('xpath=(//*[normalize-space()="Discount Info"])[1]');
  await app.sleep(2);
  // Line 1 itemLinkID shows QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Line 1 expiryDate shows 12-2028
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate" and contains(.,"12-2028")])[1]');
  // Line 1 unitToEnteredValue shows 2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"2")])[1]');
  // Line 1 salePurchaseRate shows 120.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"120.00")])[1]');
  // Line 1 DisplayAmount shows 240.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"240.00")])[1]');
  // Line 2 itemLinkID shows QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Line 2 expiryDate shows 06-2027
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="expiryDate" and contains(.,"06-2027")])[1]');
  // Line 2 unitToEnteredValue shows 3
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="unitToEnteredValue" and contains(.,"3")])[1]');
  // Line 2 amount 360.00 = 3 x 120.00 (batch QAB2 rate 120)
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"360.00")])[1]', { note: 'Line 2 amount 360.00 = 3 x 120.00 (batch QAB2 rate 120)' });
  // Two separate lines: same item, two batches
  await app.assertText('Total : 2 Product');
  // Invoice value 240 + 360 = 600
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"600.00")]');
  await app.screenshot('TC_SALE_220');
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
});
