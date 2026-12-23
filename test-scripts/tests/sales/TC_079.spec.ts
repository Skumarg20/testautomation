// TC_079: Add Multiple Barcode Items → Open Control Room → Set Barcode to Multiple → Open Sale Bill → Fill Header → Add Multiple Barcode Items
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Multiple barcode mode added the mapped item with the expected quantity.
// Source YAML: test-cases/saved/TC_079.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-09 11:48
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: QA_Item_GST12 gets barcode 9912000014 for the test; it is removed at the end
//   - Note: test.skip in ANUJ RAGHAV's spec; it runs here
// Expected:
//   - Barcode 9912000014 (Multiple) adds QA_Item_GST12, qty 2
// Destructive: yes
// spec-hash: b3ea8d68b1d99ad5
import { test, expect } from '../../lib/fixtures';

test('Add Multiple Barcode Items → Open Control Room → Set Barcode to Multiple → Open Sale Bill → Fill Header → Add Multiple Barcode Items', { tag: ['@TC_079', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_079', createsData: false });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Barcode Management = Yes for this test (put back after it); shows Barcode Required and the bill's Barcode column
  await app.ensureSetting('Barcode Management = Yes');
  // Control Room: Barcode Required = Multiple for this test (put back after it); ANUJ RAGHAV: Set Barcode to Multiple
  await app.ensureSetting('Barcode Required = Multiple');
  // Dashboard first (no bill left open)
  await app.goto('/dashboard');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+I: Item list
  await app.press('Alt+i');
  await app.sleep(5);
  // narrow the Item list to the one item first: with many items the Edit button of another row was clicked
  // (TC_074 clean-up opened 'anuj', 11-Dec-2026)
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  // Select the QA_Item_GST12 row (Edit opens the selected row)
  await app.click('xpath=//div[@role="row"]//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]', { note: 'Select the QA_Item_GST12 row (Edit opens the selected row)' });
  await app.sleep(1);
  // Edit QA_Item_GST12
  await app.click('xpath=//div[@role="row"][@row-index=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]/@row-index]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(4);
  // The form is QA_Item_GST12
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  // Barcode field (Barcode Management on)
  await app.assertVisible('#txtBarcode');
  // Barcode = 9912000014
  await app.fill('#txtBarcode', '9912000014');
  await app.press('Tab', { target: '#txtBarcode' });
  await app.sleep(1);
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  // F10 Update
  await app.click('#btnSave');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Back on the Item list (saved)
  await app.assertVisible('input#searchItems');
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  // The party list opens (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Header: party filled
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(1.5);
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Barcode cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Scan 9912000014
  await app.fill('#txt-tmp_barcode-0', '9912000014');
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  // The barcode found the item: its batch window opens
  await app.waitText('Closing Qty.', { note: 'The barcode found the item: its batch window opens' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  // Qty 2
  await app.fill('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Barcode 9912000014 gave QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST12")]');
  // Amount 240.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount"][contains(translate(normalize-space(.),",",""),"240.00")]');
  await app.screenshot('ANUJ_BC_MULTIPLE');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    // Close without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard first (no bill left open)
    await app.goto('/dashboard');
    await app.sleep(3);
    await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Alt+I: Item list
    await app.press('Alt+i');
    await app.sleep(5);
    // narrow the Item list to the one item first: with many items the Edit button of another row was clicked
    // (TC_074 clean-up opened 'anuj', 11-Dec-2026)
    await app.fill('input#searchItems', 'QA_Item_GST12');
    await app.sleep(3);
    // Select the QA_Item_GST12 row (Edit opens the selected row)
    await app.click('xpath=//div[@role="row"]//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]', { note: 'Select the QA_Item_GST12 row (Edit opens the selected row)' });
    await app.sleep(1);
    // Edit QA_Item_GST12
    await app.click('xpath=//div[@role="row"][@row-index=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]/@row-index]//button[starts-with(@id,"Grideditbtn")]');
    await app.waitText('Modify Item');
    await app.sleep(4);
    // The form is QA_Item_GST12
    await app.assertValue('#txtProduct', 'QA_Item_GST12');
    // Barcode field (Barcode Management on)
    await app.assertVisible('#txtBarcode');
    // Remove the barcode
    await app.fill('#txtBarcode', '');
    await app.press('Tab', { target: '#txtBarcode' });
    await app.sleep(1);
    await app.assertValue('#txtProduct', 'QA_Item_GST12');
    // F10 Update
    await app.click('#btnSave');
    await app.sleep(3);
    await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
    await app.sleep(1);
    // Back on the Item list (saved)
    await app.assertVisible('input#searchItems');
  });
});
