// TC_042: Create Sale Bill with Multiple Items by Description → Open Sale Bill → Fill Header → Add Multiple Items → Save Bill
// Source YAML: test-cases/saved/TC_042.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 12:59
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: Data: QA_Item_GST12 (MRP 120, 12%), QA_Item_GST5 (MRP 60, 5%); party QA_Party_Debtor
//   - Note: Items added by description (QA GST Chemist items have no barcode / item code)
// Expected:
//   - 2 products, Invoice Value 331.80, bill saved
// Destructive: yes
// spec-hash: b623e5073de568c0
import { test, expect } from '../../lib/fixtures';

test('Create Sale Bill with Multiple Items by Description → Open Sale Bill → Fill Header → Add Multiple Items → Save Bill', { tag: ['@TC_042', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_042', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // The bill is saved without an M.R. name (QA baseline of QA GST Chemist: No; put back after the test)
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Calculation Type in Sale #1 = Exclusive for this test (put back after it)
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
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
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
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
  await app.sleep(1.2);
  await app.sleep(2);
  // Product cell, row 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  // Item found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST5")]');
  // Take QA_Item_GST5
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-1' });
  // Qty 1
  await app.fill('#txt-unitToEnteredValue-1', '1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-1' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.2);
  await app.sleep(2);
  // Row 1 itemLinkID = QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST12")]');
  // Row 2 itemLinkID = QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST5")]');
  // Total : 2 Product
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Total : 2 Product")]');
  // Invoice Value 331.80 (240 + 12% and 60 + 5%)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"331.80")]');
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
  await app.screenshot('ANUJ_CR_MULTI');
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
  });
});
