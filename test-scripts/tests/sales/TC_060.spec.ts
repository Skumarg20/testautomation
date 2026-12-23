// TC_060: Ledger Master D1 & D2 Validation → Open Ledger Master → Change Discount 1 & 2 → Open Bill → Select Same Party → Add Item with Changed Discount → Validate Discount 1 & Discount 2
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Ledger-level Discount 1 and Discount 2 matched the configured test values.
// Source YAML: test-cases/saved/TC_060.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:master-discount.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-08 18:00
//   - Source: ANUJ RAGHAV's master-discount.spec.ts (Playwright), converted to Studio steps
//   - Note: Party Wise Agency Discount = Yes to set Item Discount2 on the ledger, No for the bill (with it on the agency row wins); put back after the test
//   - Note: QA_Party_Debtor Item Discount / Item Discount2 are put back to 0 at the end
// Expected:
//   - Bill for QA_Party_Debtor, QA_Item_GST12 qty 1: Disc 1.% = 7.00, Disc 2.% = 3.00
// Destructive: yes
// spec-hash: 494a8b46ffc4c5ef
import { test, expect } from '../../lib/fixtures';

test('Ledger Master D1 & D2 Validation → Open Ledger Master → Change Discount 1 & 2 → Open Bill → Select Same Party → Add Item with Changed Discount → Validate Discount 1 & Discount 2', { tag: ['@TC_060', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_060', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Party Wise Agency Discount = Yes for this test (put back after it); shows Item Discount2 on the ledger and applies the ledger discounts
  await app.ensureSetting('Party Wise Agency Discount = Yes');
  // Control Room: Party Wise Special Discount = Yes for this test (put back after it); applies the party special rate / discount in the bill
  await app.ensureSetting('Party Wise Special Discount = Yes');
  // Control Room: Volume Discount 1st? #1 = Percentage for this test (put back after it); shows the Volume Disc. column in Spec. Rates and the bill
  await app.ensureSetting('Volume Discount 1st? #1 = Percentage');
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
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Tick Item Discount (Sale) if it is not already
  await app.click('#itemDiscountSale:not(:checked)', { optional: true, insideModal: true });
  // Tick Item Discount2 (Sale) if it is not already
  await app.click('#ItemDiscountDropdownSale:not(:checked)', { optional: true, insideModal: true });
  // Tick Bill Discount2 (Sale) if it is not already
  await app.click('#billdiscount2Sale:not(:checked)', { optional: true, insideModal: true });
  // Ask Bill Discount in Amount (Sale) off
  await app.click('#saleBillDiscountInAmount:checked', { optional: true, insideModal: true });
  // Volume Discount 1 (Sale) = Percentage
  await app.select('select#discount1', 'Percentage', { insideModal: true });
  // Volume Discount 2 (Sale) = Percentage
  await app.select('select#discount2', 'Percentage', { insideModal: true });
  await app.sleep(1);
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Disc 1.% column shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")]//*[normalize-space(text())="Disc 1.%"]');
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
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(4);
  // Search QA_Party_Debtor
  await app.fill('input#SearchBox', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // Edit QA_Party_Debtor
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space()="QA_Party_Debtor"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(4);
  // Station is mandatory: pick Others if it shows empty
  await app.fill('#ddlstation:placeholder-shown', 'Others', { optional: true, note: 'Station is mandatory: pick Others if it shows empty' });
  await app.sleep(2);
  await app.press('Enter', { target: '#ddlstation', optional: true });
  await app.sleep(1);
  // Station = Others
  await app.assertValue('#ddlstation', 'Others');
  // Others tab
  await app.click('xpath=//li/a[normalize-space()="Others"]');
  await app.sleep(1.5);
  await app.click('xpath=//li/a[normalize-space()="Others"]', { optional: true });
  await app.sleep(1);
  // Spec. Rates / Discounts buttons shown
  await app.assertVisible('#btnSpec');
  // Discounts > Add Details
  await app.click('#btnDiscounts');
  await app.sleep(2.5);
  // Item Discount 7
  await app.fill('#txtItemDiscount', '7', { insideModal: true });
  // Item Discount2 3
  await app.fill('#txtItemDiscount2', '3', { insideModal: true });
  await app.press('Tab', { target: '#txtItemDiscount2' });
  await app.sleep(0.5);
  // Save
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // F10 Update
  await app.click('#btn-Update');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Back on the Ledger list (saved)
  await app.assertVisible('input#SearchBox');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(4);
  // Search QA_Party_Debtor
  await app.fill('input#SearchBox', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // Edit QA_Party_Debtor
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space()="QA_Party_Debtor"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(4);
  // Station is mandatory: pick Others if it shows empty
  await app.fill('#ddlstation:placeholder-shown', 'Others', { optional: true, note: 'Station is mandatory: pick Others if it shows empty' });
  await app.sleep(2);
  await app.press('Enter', { target: '#ddlstation', optional: true });
  await app.sleep(1);
  // Station = Others
  await app.assertValue('#ddlstation', 'Others');
  // Others tab
  await app.click('xpath=//li/a[normalize-space()="Others"]');
  await app.sleep(1.5);
  await app.click('xpath=//li/a[normalize-space()="Others"]', { optional: true });
  await app.sleep(1);
  // Spec. Rates / Discounts buttons shown
  await app.assertVisible('#btnSpec');
  // Reopen Discounts to check the saved values
  await app.click('#btnDiscounts');
  await app.sleep(2.5);
  // Saved Item Discount 7.00
  await app.assertValue('#txtItemDiscount', '7.00');
  // Saved Item Discount2 3.00
  await app.assertValue('#txtItemDiscount2', '3.00');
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
  // Control Room: Party Wise Agency Discount = No for this test (put back after it); with it on, the party's agency row (0%) wins over the ledger discount
  await app.ensureSetting('Party Wise Agency Discount = No');
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist');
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
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Tick Item Discount (Sale) if it is not already
  await app.click('#itemDiscountSale:not(:checked)', { optional: true, insideModal: true });
  // Tick Item Discount2 (Sale) if it is not already
  await app.click('#ItemDiscountDropdownSale:not(:checked)', { optional: true, insideModal: true });
  // Tick Bill Discount2 (Sale) if it is not already
  await app.click('#billdiscount2Sale:not(:checked)', { optional: true, insideModal: true });
  // Ask Bill Discount in Amount (Sale) off
  await app.click('#saleBillDiscountInAmount:checked', { optional: true, insideModal: true });
  // Volume Discount 1 (Sale) = Percentage
  await app.select('select#discount1', 'Percentage', { insideModal: true });
  // Volume Discount 2 (Sale) = Percentage
  await app.select('select#discount2', 'Percentage', { insideModal: true });
  await app.sleep(1);
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Disc 1.% column shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")]//*[normalize-space(text())="Disc 1.%"]');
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
  // Qty 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  await app.sleep(2);
  // Row 1 Disc 1.% = 7.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(translate(normalize-space(.),",",""),"7.00")]');
  // Row 1 Disc 2.% = 3.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount2"][contains(translate(normalize-space(.),",",""),"3.00")]');
  await app.screenshot('discounts on the bill');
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
    // Control Room: Party Wise Agency Discount = Yes for this test (put back after it); Item Discount2 shows only with it on
    await app.ensureSetting('Party Wise Agency Discount = Yes');
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Alt+L: Ledger list
    await app.press('Alt+l');
    await app.sleep(4);
    // Search QA_Party_Debtor
    await app.fill('input#SearchBox', 'QA_Party_Debtor');
    await app.sleep(2.5);
    // Edit QA_Party_Debtor
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space()="QA_Party_Debtor"]]//button[starts-with(@id,"Grideditbtn")]');
    await app.waitText('Modify Party');
    await app.sleep(4);
    // Station is mandatory: pick Others if it shows empty
    await app.fill('#ddlstation:placeholder-shown', 'Others', { optional: true, note: 'Station is mandatory: pick Others if it shows empty' });
    await app.sleep(2);
    await app.press('Enter', { target: '#ddlstation', optional: true });
    await app.sleep(1);
    // Station = Others
    await app.assertValue('#ddlstation', 'Others');
    // Others tab
    await app.click('xpath=//li/a[normalize-space()="Others"]');
    await app.sleep(1.5);
    await app.click('xpath=//li/a[normalize-space()="Others"]', { optional: true });
    await app.sleep(1);
    // Spec. Rates / Discounts buttons shown
    await app.assertVisible('#btnSpec');
    // Spec. Rates > Add Details
    await app.click('#btnSpec');
    await app.waitText('Party Wise Special Rate');
    await app.sleep(3);
    // QA_Item_GST12: Disc. % cell
    await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][@row-index=//ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index]//div[@col-id="Discount1"]', { insideModal: true });
    await app.sleep(0.8);
    // Disc. % 0
    await app.fill('xpath=//ngb-modal-window//input[@id=concat("txt-Discount1-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]', '0', { insideModal: true });
    await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@id=concat("txt-Discount1-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]' });
    await app.sleep(0.8);
    // Disc2.% 0
    await app.fill('xpath=//ngb-modal-window//input[@id=concat("txt-Discount2-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]', '0', { insideModal: true });
    await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@id=concat("txt-Discount2-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]' });
    await app.sleep(0.8);
    // Volume Disc. 0
    await app.fill('xpath=//ngb-modal-window//input[@id=concat("txt-VDisc-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]', '0', { insideModal: true });
    await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@id=concat("txt-VDisc-", //ngb-modal-window//div[@role="row"][.//div[@col-id="ItemName" and normalize-space()="QA_Item_GST12"]]/@row-index)]' });
    await app.sleep(0.8);
    // Ban Item
    await app.press('Enter');
    await app.sleep(0.6);
    // Ban Disc
    await app.press('Enter');
    await app.sleep(1);
    // OK
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
    await app.sleep(2.5);
    // Discounts > Add Details
    await app.click('#btnDiscounts');
    await app.sleep(2.5);
    // Item Discount 0
    await app.fill('#txtItemDiscount', '0', { insideModal: true });
    // Item Discount2 0
    await app.fill('#txtItemDiscount2', '0', { insideModal: true });
    await app.press('Tab', { target: '#txtItemDiscount2' });
    await app.sleep(0.5);
    // Save
    await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
    await app.sleep(2);
    // F10 Update
    await app.click('#btn-Update');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Back on the Ledger list (saved)
    await app.assertVisible('input#SearchBox');
    await app.press('Alt+h');
    await app.sleep(2);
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
    await app.press('Alt+n');
    // the new bill's party list (opened from the Party box when the app leaves it closed)
    await app.waitText('Select Party');
    // Close the party list
    await app.press('Escape');
    await app.sleep(1.5);
    // Sale Bill Setting
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    // Ask Bill Discount & Item Discount on Billing > Configure
    await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
    await app.waitText('Bill Discount2');
    await app.sleep(1);
    // Untick Item Discount (Sale) if it is not already
    await app.click('#itemDiscountSale:checked', { optional: true, insideModal: true });
    // Untick Item Discount2 (Sale) if it is not already
    await app.click('#ItemDiscountDropdownSale:checked', { optional: true, insideModal: true });
    // Untick Bill Discount2 (Sale) if it is not already
    await app.click('#billdiscount2Sale:checked', { optional: true, insideModal: true });
    // Ask Bill Discount in Amount (Sale) off
    await app.click('#saleBillDiscountInAmount:checked', { optional: true, insideModal: true });
    // Volume Discount 1 (Sale) = No
    await app.select('select#discount1', 'No', { insideModal: true });
    // Volume Discount 2 (Sale) = No
    await app.select('select#discount2', 'No', { insideModal: true });
    await app.sleep(1);
    // Save the card
    await app.press('F10');
    await app.sleep(3);
    // Close the settings panel
    await app.press('Escape');
    await app.sleep(3);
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
