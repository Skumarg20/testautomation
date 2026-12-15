// TC_SALE_147: Inclusive + bill discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-176 (Ajay row 176)
//   - Group: GST and tax
//   - Manual steps: Inclusive GST → apply bill discount
//   - Needs: any trade
//   - Settings (Sale Bill Setting panel): Calculation Type in Sale = Inclusive and Configure > Bill Discount (Sale) ticked during the case; restored to Exclusive / unticked
// Expected:
//   - Inclusive 112 with 10% bill discount: Invoice Value 100.80, taxable 90.00, CGST 5.40, SGST 5.40
// Destructive: yes
// spec-hash: 4030c630819a2594
import { test, expect } from '../../lib/fixtures';

test('Inclusive + bill discount → in QA GST Automobile → save → Inclusive 112 with 10% bill discount: Invoice Value 100.80, taxable 9…', { tag: ['@TC_SALE_147', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_147', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Automobile');
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Select Party');
  // Close the party list
  await app.press('Escape');
  await app.sleep(1.5);
  // Sale Bill Setting (gear)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Calculation Type in Sale = Inclusive
  await app.select('#calculationTypeForSale', 'Inclusive');
  // The app reloads the setting
  await app.sleep(20);
  // Ask Bill Discount & Item Discount: Configure
  await app.click('xpath=//*[contains(normalize-space(text()),\'Ask Bill Discount & Item Discount\')]/following::*[normalize-space(text())=\'Configure\'][1]');
  await app.waitText('Ask Bill Discount in Amount');
  // Bill Discount (Sale) is off before the click
  await app.assertVisible('#billDiscountSale:not(:checked)');
  // Bill Discount - Sale: tick
  await app.click('#billDiscountSale', { insideModal: true });
  // Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),\'Save\')]', { insideModal: true });
  await app.sleep(10);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(5);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // A new bill opens with its party list (when it does)
  await app.waitText('Select Party', { optional: true, note: 'A new bill opens with its party list (when it does)' });
  await app.sleep(1);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(2);
  // (purchase) entry-type popup, when shown
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Esc Close the empty new bill (when open)
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Exit? -> Yes, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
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
  await app.sleep(4);
  // Type QA_Item_GST12
  await app.press('Q');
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
  await app.sleep(2);
  // Select QA_Item_GST12 in the list
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Item_GST12"]', { insideModal: true, note: 'Select QA_Item_GST12 in the list' });
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  // Qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  // Qty: 1 typed
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate (GST inclusive)
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('2', { target: '#txt-salePurchaseRate-0' });
  // Rate (GST inclusive): 112 typed
  await app.assertValue('#txt-salePurchaseRate-0', '112');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Cost/margin 'Details' warning (when shown): Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Inclusive 112: CGST 6.00 (taxable 100)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Before the bill discount: 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  // Bill Discount %
  await app.click('[formcontrolname="billDiscountInPercent"]');
  // Bill discount %
  await app.press('Control+A', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('1', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('0', { target: '[formcontrolname="billDiscountInPercent"]' });
  // Bill discount %: 10 typed
  await app.assertValue('[formcontrolname="billDiscountInPercent"]', '10');
  await app.press('Tab', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.sleep(2.5);
  // After 10% bill discount: taxable 90.00, CGST 5.40
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.40"]');
  // Tax Info: SGST 5.40
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.40"]');
  // Invoice Value 100.80
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 100.80"]');
  await app.screenshot('TC_SALE_147');
  // Back to the empty product line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Escape on the unsaved bill
  await app.press('Escape');
  // Exit without saving?
  await app.waitText('without saving');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  // A new bill opens
  await app.waitText('Select Party');
  await app.sleep(1);
  // Close its party list
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Yes, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Select Party');
  // Close the party list
  await app.press('Escape');
  await app.sleep(1.5);
  // Sale Bill Setting (gear)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Calculation Type in Sale = Exclusive
  await app.select('#calculationTypeForSale', 'Exclusive');
  // The app reloads the setting
  await app.sleep(20);
  // Ask Bill Discount & Item Discount: Configure
  await app.click('xpath=//*[contains(normalize-space(text()),\'Ask Bill Discount & Item Discount\')]/following::*[normalize-space(text())=\'Configure\'][1]');
  await app.waitText('Ask Bill Discount in Amount');
  // Bill Discount (Sale) is on before the click
  await app.assertVisible('#billDiscountSale:checked');
  // Bill Discount - Sale: untick
  await app.click('#billDiscountSale', { insideModal: true });
  // Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),\'Save\')]', { insideModal: true });
  await app.sleep(10);
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(5);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // A new bill opens with its party list (when it does)
  await app.waitText('Select Party', { optional: true, note: 'A new bill opens with its party list (when it does)' });
  await app.sleep(1);
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(2);
  // (purchase) entry-type popup, when shown
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Esc Close the empty new bill (when open)
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Exit? -> Yes, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
});
