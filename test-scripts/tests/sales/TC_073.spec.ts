// TC_073: Rate H Validation → Open Item Master → Change Rate-H → Open Bill → Set Setting Rate to Rate-G → Add Item → Validate Rate
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Rate-H was applied correctly and the item amount matched the expected value.
// Source YAML: test-cases/saved/TC_073.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:rate-validation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-09 11:12
//   - Source: ANUJ RAGHAV's rate-validation.spec.ts (Playwright), converted to Studio steps
//   - Note: QA_Item_GST12 Rate-H is set to 92 for the test and put back to 0 at the end
//   - Note: Control Room > Rate Info: Rate-H required is turned on for the test and off at the end
// Expected:
//   - Bill for QA_Party_Debtor, QA_Item_GST12 qty 2: Rate = 92.00 (Rate-H), Amount = 184.00
// Destructive: yes
// spec-hash: 814c14f87b79dee3
import { test, expect } from '../../lib/fixtures';

test('Rate H Validation → Open Item Master → Change Rate-H → Open Bill → Set Setting Rate to Rate-G → Add Item → Validate Rate', { tag: ['@TC_073', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_073', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Rates Pick from Item Master or Batch #1 = ItemWise for this test (put back after it); the bill and the item form use the item master rates
  await app.ensureSetting('Rates Pick from Item Master or Batch #1 = ItemWise', { note: 'Control Room: Rates Pick from Item Master or Batch #1 = ItemWise for this test (put back after it); the bill and the item form use the item master rates' });
  // Control Room: Default Billing Rate = H-Rate for this test (put back after it); the bill picks Rate-H
  await app.ensureSetting('Default Billing Rate = H-Rate');
  // Control Room: Default Billing Rate for Counter Sale = H-Rate for this test (put back after it); the chemist bill is a counter sale: its rate column follows this
  await app.ensureSetting('Default Billing Rate for Counter Sale = H-Rate');
  // Control Room: (Rate will be asked per bill) = Yes for this test (put back after it); Billing Rate > Bill Wise: without it the chemist bill stays on M.R.P.
  await app.ensureSetting('(Rate will be asked per bill) = Yes');
  // Control Room: Batch or Item wise Last Deal in Sale #1 = No for this test (put back after it); otherwise the party's last sale rate is used
  await app.ensureSetting('Batch or Item wise Last Deal in Sale #1 = No', { note: 'Control Room: Batch or Item wise Last Deal in Sale #1 = No for this test (put back after it); otherwise the party\'s last sale rate is used' });
  // Open the Control Room
  await app.goto('/mstr/margsetup-controlroom');
  await app.sleep(6);
  // Rate Info > Configure
  await app.click('#btn1012');
  await app.waitText('Rate Info Settings');
  await app.sleep(1);
  // Rate-H required = Yes
  await app.select('#isRatehRequired', 'Yes', { insideModal: true });
  // Save
  await app.click('xpath=//ngb-modal-window//button[@id=\'btnRateInfoSave\']', { insideModal: true });
  await app.sleep(2.5);
  await app.press('Alt+h');
  await app.sleep(2);
  // Dashboard first (no bill left open)
  await app.goto('/dashboard');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Tick Advance Info (Rates C-H are on its Rate tab)
  await app.click('#moreInfo:not(:checked)', { optional: true });
  await app.sleep(1);
  // Rate tab
  await app.click('xpath=//a[normalize-space()="Rate"] | //li[normalize-space()="Rate"]', { optional: true });
  await app.sleep(1);
  // Rate-H = 92
  await app.fill('#txtrateh', '92');
  await app.press('Tab', { target: '#txtrateh' });
  await app.sleep(0.5);
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  // F10 Update
  await app.click('#btnSave');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Billing Rate popup (asked per bill), if it opens: Rate-H
  await app.select('xpath=//ngb-modal-window[.//*[normalize-space()="Billing Rate:"]]//select', 'Rate-H', { optional: true, insideModal: true });
  // Save the billing rate
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Billing Rate:"]]//button[normalize-space()="Save"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.sleep(1.5);
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Billing Rate popup (asked per bill), if it opens: Rate-H
  await app.select('xpath=//ngb-modal-window[.//*[normalize-space()="Billing Rate:"]]//select', 'Rate-H', { optional: true, insideModal: true });
  // Save the billing rate
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Billing Rate:"]]//button[normalize-space()="Save"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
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
  // Row 1 Rate = Rate-H 92.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"][contains(translate(normalize-space(.),",",""),"92.00")]');
  // Row 1 Amount = 184.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount"][contains(translate(normalize-space(.),",",""),"184.00")]');
  await app.screenshot('rate H on the bill');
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
    await app.click('#btnYes', { optional: true, insideModal: true });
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
    // Tick Advance Info (Rates C-H are on its Rate tab)
    await app.click('#moreInfo:not(:checked)', { optional: true });
    await app.sleep(1);
    // Rate tab
    await app.click('xpath=//a[normalize-space()="Rate"] | //li[normalize-space()="Rate"]', { optional: true });
    await app.sleep(1);
    // Rate-H = 0
    await app.fill('#txtrateh', '0');
    await app.press('Tab', { target: '#txtrateh' });
    await app.sleep(0.5);
    // Untick Advance Info again (as it was)
    await app.click('#moreInfo:checked', { optional: true });
    await app.sleep(1);
    await app.assertValue('#txtProduct', 'QA_Item_GST12');
    // F10 Update
    await app.click('#btnSave');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Back on the Item list (saved)
    await app.assertVisible('input#searchItems');
    // Open the Control Room
    await app.goto('/mstr/margsetup-controlroom');
    await app.sleep(6);
    // Rate Info > Configure
    await app.click('#btn1012');
    await app.waitText('Rate Info Settings');
    await app.sleep(1);
    // Rate-H required = No
    await app.select('#isRatehRequired', 'No', { insideModal: true });
    // Save
    await app.click('xpath=//ngb-modal-window//button[@id=\'btnRateInfoSave\']', { insideModal: true });
    await app.sleep(2.5);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
