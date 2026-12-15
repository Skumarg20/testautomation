// TC_SALE_219: Duplicate batch in bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-066 (Ajay row 66)
//   - Group: Batch and expiry
//   - Manual steps: Add same item and same batch twice
//   - Needs: chemist account
//   - Setting (Sale bill > Settings > Advance Setting): Indicate if Item Repeated in Bill = No (QA Chemist value); the steps switch it to Indicate on the open bill and back to No
// Expected:
//   - Indicate if Item Repeated in Bill = Indicate: adding the same item (same batch) again shows the toast 'Item Already Exists!' and the line is still added
//   - = No: the same item/batch is added again without any indication (separate lines)
// Destructive: yes
// spec-hash: f1ced1bfd9f84366
import { test, expect } from '../../lib/fixtures';

test('Duplicate batch in bill → in QA Chemist → pick QA_Item_GST12 → Indicate if Item Repeated in Bill = Indicate: adding the same item (s…', { tag: ['@TC_SALE_219', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_219', verifiedOn: '2026-11-20', createsData: false });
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
  // Bill Settings (gear icon at the top of the bill)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Indicate if Item Repeated in Bill = Indicate (applies to the open bill)
  await app.select('#IndicateIfItemRepeatedInBill', 'Indicate');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#IndicateIfItemRepeatedInBill >> visible=true', 'Indicate');
  // Close the settings panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  // Barcode cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Click QA_Item_GST12 in the list (a click selects it)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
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
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(2);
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
  // Pick the same item QA_Item_GST12 again on line 2
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true, note: 'Pick the same item QA_Item_GST12 again on line 2' });
  // Indicate: the app shows the toast 'Item Already Exists!'
  await app.waitText('Item Already Exists');
  // The batch window still opens: the repeated item is allowed
  await app.waitText('Closing Qty.', { note: 'The batch window still opens: the repeated item is allowed' });
  await app.sleep(2);
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Same batch QAB1 again
  await app.press('Enter', { note: 'Same batch QAB1 again' });
  await app.sleep(2);
  // Line 2 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_SALE_219_indicate');
  // Bill Settings (gear icon at the top of the bill)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Indicate if Item Repeated in Bill = No (QA Chemist value)
  await app.select('#IndicateIfItemRepeatedInBill', 'No');
  // Let the panel refresh
  await app.sleep(4);
  await app.assertValue('#IndicateIfItemRepeatedInBill >> visible=true', 'No');
  // Close the settings panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  // Barcode cell of line 3
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Enter on the empty Barcode cell of line 3 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 3 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick the same item QA_Item_GST12 again on line 3
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true, note: 'Pick the same item QA_Item_GST12 again on line 3' });
  await app.sleep(2);
  // No: no 'Item Already Exists' indication
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Item Already Exists")]');
  // The batch window still opens: the repeated item is allowed
  await app.waitText('Closing Qty.', { note: 'The batch window still opens: the repeated item is allowed' });
  await app.sleep(2);
  // Type QAB1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true, note: 'Type QAB1 in the batch window search' });
  await app.sleep(2);
  // Click batch QAB1 (the search moves it up but keeps the highlight on another row)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Click batch QAB1 (the search moves it up but keeps the highlight on another row)' });
  await app.sleep(1);
  // Same batch QAB1 again
  await app.press('Enter', { note: 'Same batch QAB1 again' });
  await app.sleep(2);
  // Line 3 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="2"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-2' });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_SALE_219_no');
  // Three lines of the same item and batch are on the bill
  await app.assertText('Total : 3 Product', { note: 'Three lines of the same item and batch are on the bill' });
  await app.cleanup(async () => {
    // Bill Settings (gear icon at the top of the bill)
    await app.click('#aControlRoomSetting');
    await app.sleep(3);
    // Advance Setting tab
    await app.click('xpath=(//tabs//ul/li)[last()]');
    await app.sleep(2);
    // Make sure the setting is back to No (QA Chemist value)
    await app.select('#IndicateIfItemRepeatedInBill', 'No');
    // Let the panel refresh
    await app.sleep(4);
    await app.assertValue('#IndicateIfItemRepeatedInBill >> visible=true', 'No');
    // Close the settings panel (applies at once)
    await app.press('Escape');
    await app.sleep(3);
  });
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
