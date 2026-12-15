// TC_CSAL_047: Bill discount in amount 20 on a bill of 50 gives invoice 30.00 (regression MBC-16379)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, calculation, discount, regression, passed
// Preconditions:
//   - Settings: Ask Bill Discount in Amount = Yes; item 0% tax (also repeat with 12% exclusive)
//   - Manual steps: Sale > Bill -> item rate 50 qty 1 -> Tab -> bill discount amount 20 -> Save
//   - KB: jira:MBC-16379 (bug showed 30.95), sales-purchase/07 2.4
//   - Settings: Ask Bill Discount & Item Discount on Billing > Configure: Bill Discount (Sale) and Ask Bill Discount in Amount (Sale) ticked during the steps (both off before; unticked at the end)
// Expected:
//   - 0% tax: invoice 30.00. 12% exclusive: taxable 30.00, tax 3.60, invoice 33.60
// Destructive: yes
// spec-hash: a33fbbdb9c2b7df7
import { test, expect } from '../../lib/fixtures';

test('Bill discount in amount 20 on a bill of 50 gives invoice 30.00 (regression MBC… → in QA GST Mobile Trade → save → 0% tax: invoice 30.00. 12% exclusive: taxable 30.00, tax 3.60, invoic…', { tag: ['@TC_CSAL_047', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_047', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade', { preconds: ['Ask Bill Discount in Amount = Yes'] });
  // Precondition: Ask Bill Discount in Amount = Yes
  await app.ensureSetting('Ask Bill Discount in Amount = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('#sale-bill-discount');
  await app.waitText('Ask Bill Discount in Amount');
  await app.sleep(1);
  // Bill Discount (Sale) toggled
  await app.click('#billDiscountSale', { insideModal: true });
  // Ask Bill Discount in Amount (Sale) toggled
  await app.click('#saleBillDiscountInAmount', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(.,"Save")]', { insideModal: true });
  await app.sleep(2);
  // Close the panel
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_Nil (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_Nil (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('N');
  await app.press('i');
  await app.press('l');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_Nil"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 50
  await app.press('5');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // 0% item: 1 x 50 = 50.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 50.00"]');
  // 'Bill Disc. Amt.' field is shown
  await app.assertVisible('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]');
  // Bill Disc. Amt.
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]');
  await app.press('Control+a', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('2', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('0', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('Tab', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.sleep(2);
  // Tax Info: CGST 0.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Bill discount amount 20 on 50: invoice 30.00 (not 30.95)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 30.00"]');
  await app.screenshot('TC_CSAL_047_0pct');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // F10 again if the cursor stopped
  await app.press('F10', { optional: true });
  // Saved: Print window
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 50
  await app.press('5');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // 12% exclusive: 50 + 6 = 56.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 56.00"]');
  // Bill Disc. Amt.
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]');
  await app.press('Control+a', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('2', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('0', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.press('Tab', { target: 'xpath=//input[starts-with(@id,"txtbillDiscountAmount")]' });
  await app.sleep(2);
  // CGST 1.80 on taxable 30
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="1.80"]');
  // Tax Info: SGST 1.80
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="1.80"]');
  // Taxable 30.00 + tax 3.60 = 33.60
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 33.60"]');
  await app.screenshot('TC_CSAL_047');
  // Put the Configure ticks back (were off)
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.click('#sale-bill-discount');
  await app.waitText('Ask Bill Discount in Amount');
  await app.sleep(1);
  await app.click('#billDiscountSale', { insideModal: true });
  await app.click('#saleBillDiscountInAmount', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(.,"Save")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
