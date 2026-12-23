// TC_CSAL_054: Amount Calculation on Billing = Rate x Quantity - Discount changes the grid Amount column
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, calculation, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Amount Calculation on Billing = Rate * Quantity, then the discount option
//   - Data: item rate 100 qty 2 disc 10%
//   - KB: registry setting 179; verification-frontend 4.2 (amountCalculationOnBilling sale 6777-6782); careportal:296785#0/#1
//   - Answered from KB: careportal:296785 - 'Amount Calculation on Billing' options: Case 1 'Rate*QTY' and 'Rate*Qty-Discount' (Amount = rate x qty less the item discount); a further 'Net Am...' option is cut in the chunk.
//   - Data: QA_Item_Z045 rate 50 (expected values scaled from the case: rate 100 -> 50)
// Expected:
//   - Rate*QTY: Amount column 100.00 (2 x 50, 10% discount ignored)
//   - Rate*Qty-Discount: Amount column 90.00
// Destructive: yes
// spec-hash: 20a64f6843e24c65
import { test, expect } from '../../lib/fixtures';

test('Amount Calculation on Billing = Rate x Quantity - Discount changes the grid Amo… → in QA Computer Hardware → pick QA_Party_Debtor → Rate*QTY: Amount column 100.00 (2 x 50, 10% discount ignored)', { tag: ['@TC_CSAL_054', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_054', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Amount Calculation on Billing = Rate * Quantity'] });
  // Precondition: Amount Calculation on Billing = Rate * Quantity
  await app.ensureSetting('Amount Calculation on Billing = Rate * Quantity', { optionalEnv: true });
  await app.press('Alt+H');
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
  // Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Amount Calculation On Billing = Rate * Quantity
  await app.select('#amountCalculationOnBilling', 'Rate * Quantity');
  await app.sleep(2);
  await app.assertValue('#amountCalculationOnBilling', 'Rate * Quantity');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_Z045
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Pick QA_Item_Z045
  await app.press('Enter', { note: 'Pick QA_Item_Z045' });
  // QA_Item_Z045 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Disc 1 % 10
  await app.press('1');
  await app.press('0');
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Line 1 Amount column 100.000
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.000")]');
  await app.screenshot('TC_CSAL_054_rq');
  // Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Amount Calculation On Billing = Rate * Quantity - Discount
  await app.select('#amountCalculationOnBilling', 'Rate * Quantity - Discount');
  await app.sleep(2);
  await app.assertValue('#amountCalculationOnBilling', 'Rate * Quantity - Discount');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Second Product cell
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_Z045
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Pick QA_Item_Z045
  await app.press('Enter', { note: 'Pick QA_Item_Z045' });
  // QA_Item_Z045 is on line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Disc 1 % 10
  await app.press('1');
  await app.press('0');
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-2');
  await app.sleep(1);
  // Line 2 Amount column 90.000
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"90.000")]');
  await app.screenshot('TC_CSAL_054');
  await app.cleanup(async () => {
    // Sale Bill Setting (Settings icon on the bill)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.clickText('Advance Setting', { insideModal: true });
    // Amount Calculation On Billing = Rate * Quantity
    await app.select('#amountCalculationOnBilling', 'Rate * Quantity');
    await app.sleep(2);
    await app.assertValue('#amountCalculationOnBilling', 'Rate * Quantity');
    // Close the settings panel
    await app.click('button.itemcontrolClose >> visible=true');
    await app.sleep(2);
    // Leave the bill without saving
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
