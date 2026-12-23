// TC_074: Add Items by Master Barcode → Open Control Room → Set Barcode to Master Wise → Open Sale Bill → Fill Header → Add Items
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Master-wise barcode added the correct item and the bill was saved with the expected invoice value.
// Source YAML: test-cases/saved/TC_074.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-09 11:29
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: QA_Item_GST12 gets barcode 9912000012 for the test; it is removed at the end
//   - Note: Patient & Doctor Name Must = Yes: Sample Patient is picked
// Expected:
//   - Barcode 9912000012 adds QA_Item_GST12; bill saved, Invoice Value 268.80
// Destructive: yes
// spec-hash: 73790707477181fd
import { test, expect } from '../../lib/fixtures';

test('Add Items by Master Barcode → Open Control Room → Set Barcode to Master Wise → Open Sale Bill → Fill Header → Add Items', { tag: ['@TC_074', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_074', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // The bill is saved without an M.R. name (QA baseline of QA GST Chemist: No; put back after the test)
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+h');
  await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Calculation Type in Sale #1 = Exclusive for this test (put back after it)
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
  // Control Room: Barcode Management = Yes for this test (put back after it); shows Barcode Required, the Barcode field on the item and the bill's Barcode column
  await app.ensureSetting('Barcode Management = Yes');
  // Control Room: Barcode Required = Master wise for this test (put back after it); the barcode lives on the item master
  await app.ensureSetting('Barcode Required = Master wise');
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
  // Barcode = 9912000012
  await app.fill('#txtBarcode', '9912000012');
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
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // Doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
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
  // Scan 9912000012
  await app.fill('#txt-tmp_barcode-0', '9912000012');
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
  // Barcode 9912000012 gave QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST12")]');
  // Invoice Value 268.80
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"268.80")]');
  // Bill No. (ANUJ RAGHAV: entryNo)
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // F10 Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE (unpaid: party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  // Print window = bill saved
  // App 4.3.617.b shows no Print window after this save (the saved bill stays open); ANUJ RAGHAV's test only closes it when it comes
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  await app.screenshot('ANUJ_BC_MASTER');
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
