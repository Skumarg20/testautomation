// TC_078: Add Items by Batch Barcode → Open Control Room → Set Barcode to Batch Wise → Open Sale Bill → Fill Header → Add Batch Item
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Batch-wise barcode added the correct item, batch QA_B1 and quantity.
// Source YAML: test-cases/saved/TC_078.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-09 11:48
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: batch QAB1 of QA_Item_GST12 gets barcode 9912000013 for the test; it is removed at the end
// Expected:
//   - Batch barcode 9912000013 adds QA_Item_GST12, batch QAB1, qty 2
// Destructive: yes
// spec-hash: 5e3a9704346ad063
import { test, expect } from '../../lib/fixtures';

test('Add Items by Batch Barcode → Open Control Room → Set Barcode to Batch Wise → Open Sale Bill → Fill Header → Add Batch Item', { tag: ['@TC_078', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_078', createsData: false });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('xpath=//ngb-modal-window[not(contains(translate(.,"DELET","delet"),"delete"))]//button[@id="btnYes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Barcode Management = Yes for this test (put back after it); shows Barcode Required and the bill's Barcode column
  await app.ensureSetting('Barcode Management = Yes');
  // Control Room: Barcode Required = Batch wise for this test (put back after it); the batch form shows BarCode
  await app.ensureSetting('Barcode Required = Batch wise', { note: 'Control Room: Barcode Required = Batch wise for this test (put back after it); the batch form shows BarCode' });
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
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found: QA_Item_GST12 is the first row (the search has filtered)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  // Edit (pencil) on batch QAB1
  await app.click('xpath=//ngb-modal-window//div[@role="row"][@row-index=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]/@row-index]//button[starts-with(@id,"Grideditbtn")]', { insideModal: true, note: 'Edit (pencil) on batch QAB1' });
  await app.waitText('Batch Details');
  await app.sleep(2);
  // Batch Details of QA_Item_GST12 / QAB1
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Batch Details")][contains(.,"QA_Item_GST12")][contains(.,"QAB1")]', { note: 'Batch Details of QA_Item_GST12 / QAB1' });
  // BarCode = 9912000013
  await app.fill('#txtBarCode', '9912000013', { insideModal: true });
  await app.press('Tab', { target: '#txtBarCode' });
  await app.sleep(0.8);
  // F10 Update
  await app.click('xpath=//ngb-modal-window[contains(.,"Batch Details")]//button[contains(normalize-space(),"Update")]', { insideModal: true });
  await app.sleep(3);
  // Back on the batch window (saved)
  await app.waitText('Closing Qty.', { note: 'Back on the batch window (saved)' });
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
  // Scan 9912000013
  await app.fill('#txt-tmp_barcode-0', '9912000013');
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  await app.sleep(3);
  // Barcode 9912000013 gave QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST12")]');
  // and batch QAB1 (no batch window)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(translate(normalize-space(.),",",""),"QAB1")]', { note: 'and batch QAB1 (no batch window)' });
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  // Qty 2
  await app.fill('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Amount 240.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount"][contains(translate(normalize-space(.),",",""),"240.00")]');
  await app.screenshot('ANUJ_BC_BATCH_BATCHWISE');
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
    // Product cell, row 1
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
    // Open Select Item
    await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
    await app.waitText('Total no of items');
    await app.sleep(1.5);
    // Search QA_Item_GST12
    await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
    await app.sleep(2);
    // Item found: QA_Item_GST12 is the first row (the search has filtered)
    await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"][contains(.,"QA_Item_GST12")]');
    // Take QA_Item_GST12
    await app.press('Enter', { target: 'input#searchItems' });
    // Batch window
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    // Edit (pencil) on batch QAB1
    await app.click('xpath=//ngb-modal-window//div[@role="row"][@row-index=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]/@row-index]//button[starts-with(@id,"Grideditbtn")]', { insideModal: true, note: 'Edit (pencil) on batch QAB1' });
    await app.waitText('Batch Details');
    await app.sleep(2);
    // Batch Details of QA_Item_GST12 / QAB1
    await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Batch Details")][contains(.,"QA_Item_GST12")][contains(.,"QAB1")]', { note: 'Batch Details of QA_Item_GST12 / QAB1' });
    // Remove the batch barcode
    await app.fill('#txtBarCode', '', { insideModal: true, note: 'Remove the batch barcode' });
    await app.press('Tab', { target: '#txtBarCode' });
    await app.sleep(0.8);
    // F10 Update
    await app.click('xpath=//ngb-modal-window[contains(.,"Batch Details")]//button[contains(normalize-space(),"Update")]', { insideModal: true });
    await app.sleep(3);
    // Back on the batch window (saved)
    await app.waitText('Closing Qty.', { note: 'Back on the batch window (saved)' });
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
  });
});
