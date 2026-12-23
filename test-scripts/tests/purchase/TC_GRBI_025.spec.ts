// TC_GRBI_025: Kirana purchase Invoice Value formula exclusive vs inclusive
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, calculation, gst, passed
// Preconditions:
//   - Data: local supplier; item GST 5%; additional ledger 'Freight' amount 20.00
//   - Manual steps: Purchase > Bill -> Qty 10, Rate 100 -> add Freight 20 in Additional Details -> note Invoice Value; repeat with Calculation Type in Purchase = Inclusive
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Invoice Value = ((Rate*Qty)-Discounts)+Tax+Additional Amount; inclusive = ((Rate*Qty)-Discounts)+Additional Amount)
//   - Setting: Calculation Type in Purchase (Purchase Bill Setting panel on the bill) = Exclusive, then Inclusive; restored to Exclusive
// Expected:
//   - Exclusive: 1000 + 50 + 20 = 1070.00
//   - Inclusive: 1000 + 20 = 1020.00 (tax included in rate)
// spec-hash: f20cbab3e6eec33f
import { test, expect } from '../../lib/fixtures';

test('Kirana purchase Invoice Value formula exclusive vs inclusive → in QA GST Grocery → pick QA_Supplier_Reg → Exclusive: 1000 + 50 + 20 = 1070.00', { tag: ['@TC_GRBI_025', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_025', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Calculation Type in Purchase #2 = Exclusive'] });
  // Precondition: Calculation Type in Purchase #2 = Exclusive
  await app.ensureSetting('Calculation Type in Purchase #2 = Exclusive', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(1.5);
  // Choose manual entry (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true, note: 'Choose manual entry (when asked)' });
  await app.sleep(1);
  // Purchase Bill Setting (gear)
  await app.click('#aControlRoomSetting');
  await app.waitText('Purchase Bill Setting');
  await app.sleep(1);
  // Calculation Type in Purchase is Exclusive
  await app.assertValue('#calculationTypeForPurchase', 'Exclusive');
  // Calculation Type in Purchase = Exclusive
  await app.select('#calculationTypeForPurchase', 'Exclusive');
  // The app reloads the setting
  await app.sleep(20);
  // Apply
  await app.press('Escape');
  // The app saves the setting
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
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Search QA_Supplier_Reg in the supplier list
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@placeholder="Search here.."]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  // Invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{{batch_no}}');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on M.R.P
  await app.assertVisible('#txt-batchLinkID-0:focus');
  await app.sleep(1);
  // M.R.P as offered
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.sleep(1);
  // Qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Qty: 10 typed
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate: 100 typed
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  // Rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // Cursor on Disc %
  await app.assertVisible('#txt-discount1-0:focus');
  // Disc %
  await app.press('Enter', { target: '#txt-discount1-0' });
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Additional Details: empty line
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="ledgerLinkID"]');
  // Space: ledger list
  await app.press('Space');
  await app.waitText('Select Expense');
  // Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on %
  await app.assertVisible('#txt-percentage-2:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('2', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  // Freight 20
  await app.assertValue('#txt-amount-2', '20');
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // If the next line opened the expense list: close it (x)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space(text())="Select Expense"]]//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Exclusive: CGST 25.00 on 1000
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="25.00"]');
  // Tax Info: SGST 25.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="25.00"]');
  // Exclusive: 1000 + 50 + 20 = 1,070.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,070.00")]');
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
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(1.5);
  // Choose manual entry (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true, note: 'Choose manual entry (when asked)' });
  await app.sleep(1);
  // Purchase Bill Setting (gear)
  await app.click('#aControlRoomSetting');
  await app.waitText('Purchase Bill Setting');
  await app.sleep(1);
  // Calculation Type in Purchase = Inclusive
  await app.select('#calculationTypeForPurchase', 'Inclusive');
  // The app reloads the setting
  await app.sleep(20);
  // Apply
  await app.press('Escape');
  // The app saves the setting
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
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Search QA_Supplier_Reg in the supplier list
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@placeholder="Search here.."]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  // Invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', '{{batch_no}}');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on M.R.P
  await app.assertVisible('#txt-batchLinkID-0:focus');
  await app.sleep(1);
  // M.R.P as offered
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.sleep(1);
  // Qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Qty: 10 typed
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate: 100 typed
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  // Rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // Cursor on Disc %
  await app.assertVisible('#txt-discount1-0:focus');
  // Disc %
  await app.press('Enter', { target: '#txt-discount1-0' });
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Additional Details: empty line
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="ledgerLinkID"]');
  // Space: ledger list
  await app.press('Space');
  await app.waitText('Select Expense');
  // Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on %
  await app.assertVisible('#txt-percentage-2:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('2', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  // Freight 20
  await app.assertValue('#txt-amount-2', '20');
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // If the next line opened the expense list: close it (x)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space(text())="Select Expense"]]//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Inclusive: 1000 + 20 = 1,020.00 (tax inside the rate)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,020.00")]');
  await app.screenshot('TC_GRBI_025');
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
  await app.cleanup(async () => {
    // Purchase bill (Alt+P)
    await app.press('Alt+P');
    await app.waitText('Select Party');
    // Close the supplier list
    await app.press('Escape');
    await app.sleep(1.5);
    // Choose manual entry (when asked)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true, note: 'Choose manual entry (when asked)' });
    await app.sleep(1);
    // Purchase Bill Setting (gear)
    await app.click('#aControlRoomSetting');
    await app.waitText('Purchase Bill Setting');
    await app.sleep(1);
    // Calculation Type in Purchase = Exclusive
    await app.select('#calculationTypeForPurchase', 'Exclusive');
    // The app reloads the setting
    await app.sleep(20);
    // Apply
    await app.press('Escape');
    // The app saves the setting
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
    await app.press('Alt+H');
  });
});
