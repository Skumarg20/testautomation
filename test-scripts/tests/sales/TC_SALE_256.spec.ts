// TC_SALE_256: Verify Free Quantity Required in Decimal working under all the required conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-073 (Sale checklist row 73)
//   - Group: General
//   - Needs: any trade
//   - Settings: Sale Bill Setting > Advance Setting > Free Quantity Required in Sale (= Control Room #3) and Free Quantity Required in Decimal #3, set by the steps and put back (No / Always)
// Expected:
//   - Free Quantity Required in Sale = Yes: a Free column is asked after Qty
//   - A decimal free (1.5) on an item without Unit in Decimal asks Net Scheme Allowed ?
//   - No: free cut to the whole number 1.00, Invoice 3 x 100 = 300.00
//   - Yes: free stays 1.50 and the 0.5 is valued as scheme 50.00, Invoice 250.00
//   - Free Quantity Required in Decimal = Always and = If In Master give the same result for this item
// Destructive: yes
// spec-hash: f26a67321d50c61a
import { test, expect } from '../../lib/fixtures';

test('Verify Free Quantity Required in Decimal working under all the required conditi… → in QA Computer Hardware → Free Quantity Required in Sale = Yes: a Free column is asked after Qty', { tag: ['@TC_SALE_256', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_256', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes (was No)
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = If In Master (was Always)
  await app.select('#freeQuantityRequiredinDecimal', 'If In Master');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'If In Master');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters as you type)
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
  // Click QA_Item_GST12 in the item list
  await app.clickText('QA_Item_GST12', { insideModal: true });
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free column is asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free 1.5 (decimal) on an item without Unit in Decimal
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  // The app asks 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // No
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.00")]');
  // No: free cut to 1.00, 3 x 100 = 300.00 charged
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"300.00")]');
  await app.screenshot('TC_SALE_256_ifinmaster');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = Always
  await app.select('#freeQuantityRequiredinDecimal', 'Always');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'Always');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters as you type)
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
  // Click QA_Item_GST12 in the item list
  await app.clickText('QA_Item_GST12', { insideModal: true });
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free column is asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free 1.5 (decimal) on an item without Unit in Decimal
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  // The app asks 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.50")]');
  // Yes: free stays 1.50, the 0.5 fraction is valued as scheme (50.00): 300 - 50 = 250.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"250.00")]');
  await app.screenshot('TC_SALE_256');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale back to No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
