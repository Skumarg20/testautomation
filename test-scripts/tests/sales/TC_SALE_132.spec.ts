// TC_SALE_132: Sale type change
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-074 (Ajay row 74)
//   - Group: GST and tax
//   - Manual steps: Add items → change sale type
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Advance > Ask Sale Type at billing (#txtisSaleTypeForBilling) = Yes during the case, No before/after
// Expected:
//   - Applicable tax/rate should recalculate correctly
// Known issue: yes
// spec-hash: bb28beadd5ac11d8
import { test, expect } from '../../lib/fixtures';

test('Sale type change → in QA GST Grocery → Applicable tax/rate should recalculate correctly', { tag: ['@TC_SALE_132', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_132', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Ask Sale Type at billing = Yes during the case, No before/after'] });
  // Precondition: Ask Sale Type at billing = Yes during the case, No before/after
  await app.ensureSetting('Ask Sale Type at billing = Yes during the case, No before/after', { optionalEnv: true });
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
  await app.clickText('Advance Setting', { insideModal: true });
  await app.sleep(1);
  // Ask Sale Type at billing = Yes
  await app.select('#txtisSaleTypeForBilling', 'Yes');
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
  await app.assertValue('[formcontrolname="billTypeName"]', 'Item wise');
  // Cursor on the first product cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.sleep(1);
  // Type QA_Item_GST5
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
  await app.press('5');
  await app.sleep(1.5);
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  // Qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  // Qty: 2 typed
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 105 (inclusive): next line
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Item wise 5% inclusive: CGST 5.00 (taxable 200)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.00"]');
  // Tax Info: SGST 5.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.00"]');
  // Invoice Value 210.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 210.00"]');
  // Back to Sale Type
  await app.click('[formcontrolname="billTypeName"]');
  // Sale type list
  await app.press('Space');
  await app.waitText('Sale Master');
  // Change to GST Sale - 12%
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="GST Sale - 12%"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="billTypeName"]', 'GST Sale - 12%');
  await app.screenshot('TC_SALE_132');
  // Tax recalculated at 12%: CGST Output 11.25 (210 incl. -> taxable 187.50)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="ledgerLinkID"][contains(.,"CGST Output")]]//div[@col-id="amount"][contains(.,"11.25")]');
  // SGST Output 11.25
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="ledgerLinkID"][contains(.,"SGST Output")]]//div[@col-id="amount"][contains(.,"11.25")]');
  await app.cleanup(async () => {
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
    await app.clickText('Advance Setting', { insideModal: true });
    await app.sleep(1);
    // Ask Sale Type at billing = No
    await app.select('#txtisSaleTypeForBilling', 'No');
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
});
