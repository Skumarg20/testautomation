// TC_057: Bill Discount 1 & 2 Validation In Inclusive GST → Enable Inclusive GST → Apply Bill Discount 1 & 2 → Validate Invoice Amount
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Failed – Inclusive bill calculation shows an incorrect second discount (approximately ₹1.79 instead of ₹17.90). Investigate the Bill Discount 1/2 calculation sequence.
// Source YAML: test-cases/saved/TC_057.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:bill-discount.spec.ts, priority-medium, app-defect?
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 15:48
//   - Source: ANUJ RAGHAV's bill-discount.spec.ts (Playwright), converted to Studio steps
//   - Note: Settings: Calculation Type in Sale = Inclusive (set by the test, put back after it)
//   - Note: Settings: discount columns + Bill Discount2 turned on by the test in Sale Bill Setting and put back
//   - Note: Data: QA_Item_GST12 qty 2, Disc 3/4 %, Vol. Disc 5/6 %; Bill Disc 1 10% + Bill Disc 2 10%
//   - Note: Open question: the app takes off only 1.79 for Bill Disc 2 = 10% when Bill Disc 1 = 10% is also given on a bill with item discounts (seen 07-12-2026: invoice 198.48 / 177.21). Expected the two slabs to combine as 1-(1-d1)(1-d2), as they do in QA Grocery (TC_CSAL_044).
// Expected:
//   - Invoice Value 161.11 (CGST = SGST = 8.63)
// spec-hash: bf54cc54a0e305e9
import { test, expect } from '../../lib/fixtures';

test('Bill Discount 1 & 2 Validation In Inclusive GST → Enable Inclusive GST → Apply Bill Discount 1 & 2 → Validate Invoice Amount', { tag: ['@TC_057', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_057', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Calculation Type in Sale #1 = Inclusive for this test (put back after it)
  await app.ensureSetting('Calculation Type in Sale #1 = Inclusive');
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
  await app.press('Control+a', { target: '#txt-discount1-0' });
  // Disc 1 % 3
  await app.fill('#txt-discount1-0', '3');
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-discount2-0' });
  // Disc 2 % 4
  await app.fill('#txt-discount2-0', '4');
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-volumediscount-0' });
  // Vol. Disc1 % 5
  await app.fill('#txt-volumediscount-0', '5');
  await app.press('Enter', { target: '#txt-volumediscount-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-volumediscount2-0' });
  // Vol. Disc2 % 6
  await app.fill('#txt-volumediscount2-0', '6');
  await app.press('Enter', { target: '#txt-volumediscount2-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Row 1 discount1 = 3.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(translate(normalize-space(.),",",""),"3.00")]');
  // Row 1 discount2 = 4.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount2"][contains(translate(normalize-space(.),",",""),"4.00")]');
  // Row 1 volumediscount = 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount"][contains(translate(normalize-space(.),",",""),"5")]');
  // Row 1 volumediscount2 = 6
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount2"][contains(translate(normalize-space(.),",",""),"6")]');
  // Volume Disc. 26.40 = 11% of 240.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Volume Disc.")]/following::*[contains(normalize-space(),"26.40")][1]');
  // Item Disc. 1 6.41
  await app.assertVisible('xpath=//*[normalize-space()="Item Disc. 1"]/following::*[contains(normalize-space(),"6.41")][1]');
  // Item Disc. 2 8.29
  await app.assertVisible('xpath=//*[normalize-space()="Item Disc. 2"]/following::*[contains(normalize-space(),"8.29")][1]');
  // Bill Discount 1: 10%
  await app.click('[formcontrolname="billDiscountInPercent"]');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.fill('[formcontrolname="billDiscountInPercent"]', '10');
  await app.press('Enter', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.sleep(2);
  // Bill Discount 2: 10%
  await app.click('[formcontrolname="billDiscountInPercent2"]');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent2"]' });
  await app.fill('[formcontrolname="billDiscountInPercent2"]', '10');
  await app.press('Enter', { target: '[formcontrolname="billDiscountInPercent2"]' });
  await app.sleep(2);
  // CGST 8.63
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(translate(normalize-space(.),",",""),"8.63")][1]');
  // SGST 8.63
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(translate(normalize-space(.),",",""),"8.63")][1]');
  // Invoice Value 161.11 (Inclusive; taxable 143.85)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"161.11")]');
  await app.screenshot('ANUJ_BD_6');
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
