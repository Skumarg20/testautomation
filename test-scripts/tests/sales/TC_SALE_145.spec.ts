// TC_SALE_145: Inclusive + discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-174 (Ajay row 174)
//   - Group: GST and tax
//   - Manual steps: Inclusive GST → apply item discount
//   - Needs: any trade
//   - Setting: Calculation Type in Sale (Sale Bill Setting panel) = Inclusive during the case, Exclusive before/after
// Expected:
//   - Inclusive rate 112, disc 10%: Invoice Value 100.80, taxable 90.00, CGST 5.40, SGST 5.40
// spec-hash: c3e23defb8e28b45
import { test, expect } from '../../lib/fixtures';

test('Inclusive + discount → in QA GST Mobile Trade → Inclusive rate 112, disc 10%: Invoice Value 100.80, taxable 90.00, CG…', { tag: ['@TC_SALE_145', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_145', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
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
  // Apply
  await app.press('Escape');
  await app.sleep(10);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // If a new bill opened: close its party list
  await app.press('Escape');
  await app.sleep(1.5);
  // (purchase) entry-type popup, when shown
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Esc Close the new empty bill, when open
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Yes, when asked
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
  await app.sleep(1.5);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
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
  await app.sleep(1);
  // Cursor on Disc %
  await app.assertVisible('#txt-discount1-0:focus');
  // Item discount %
  await app.press('Control+A', { target: '#txt-discount1-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  await app.press('0', { target: '#txt-discount1-0' });
  // Item discount %: 10 typed
  await app.assertValue('#txt-discount1-0', '10');
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Discount store popup (when shown): Don't Store
  await app.clickText('Don\'t Store', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Inclusive 112 - 10% = 100.80 -> taxable 90.00, CGST 5.40
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.40"]');
  // Tax Info: SGST 5.40
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.40"]');
  // Invoice Value 100.80
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 100.80"]');
  await app.screenshot('TC_SALE_145');
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // If a new bill opened: close its party list
  await app.press('Escape');
  await app.sleep(1.5);
  // (purchase) entry-type popup, when shown
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Esc Close the new empty bill, when open
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Yes, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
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
  // Calculation Type in Sale is Inclusive
  await app.assertValue('#calculationTypeForSale', 'Inclusive');
  // Calculation Type in Sale = Exclusive
  await app.select('#calculationTypeForSale', 'Exclusive');
  // The app reloads the setting
  await app.sleep(20);
  // Apply
  await app.press('Escape');
  await app.sleep(10);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // If a new bill opened: close its party list
  await app.press('Escape');
  await app.sleep(1.5);
  // (purchase) entry-type popup, when shown
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Esc Close the new empty bill, when open
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Yes, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
});
