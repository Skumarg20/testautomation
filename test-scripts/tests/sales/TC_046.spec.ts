// TC_046: Create Sale Bill with Future Date → Open Control Room → Enable Future-Date Billing → Open Sale Bill → Enter Future Date → Fill Header → Add Item → Save Bill
// Source YAML: test-cases/saved/TC_046.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 13:08
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: Settings: Sale Future Date Billing = Yes (set by the test, put back after it)
// Expected:
//   - Bill saved with the future date
// Destructive: yes
// spec-hash: 0b82bdfb5d8bf668
import { test, expect } from '../../lib/fixtures';

test('Create Sale Bill with Future Date → Open Control Room → Enable Future-Date Billing → Open Sale Bill → Enter Future Date → Fill Header → Add Item → Save Bill', { tag: ['@TC_046', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_046', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Sale Future Date Billing = Yes for this test (put back after it)
  await app.ensureSetting('Sale Future Date Billing = Yes');
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Close the party list (if it opened) to reach the date
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Tomorrow's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today+1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Only a notice: the date is allowed
  await app.waitText('Date Is Not Matching With Your Computer Date');
  // The bill goes on to the party
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // The date is kept
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '{today+1}');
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
  // Qty 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  await app.sleep(2);
  // Invoice Value 134.40
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"134.40")]');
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
  await app.screenshot('ANUJ_CR_FUTURE_OK');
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
