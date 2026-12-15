// TC_CSAL_081: Negative-stock prompt in Sale Bill - choosing Yes continues, closing it keeps the old quantity
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, stock, passed
// Preconditions:
//   - Settings: negative stock asks before going negative (prompt option)
//   - Manual steps: Sale > Bill -> item with stock 1 -> qty 3
//   - KB: inventory-transaction/shared-child-components.md 8 (StockNegativeAllowedComponent three options; option 2 = Yes); registry lookup type 1024 StockNegativeAllowedType (5 values; 1 = 'Yes')
//   - Open question: re-checked KB - lookup 1024 StockNegativeAllowedType has 5 active values (1 = 'Yes'); the labels of the three prompt options are not in the KB.
//   - Data: QA_Item_NoStock with negative stock (-2), batch QANEG1
//   - Settings: sale bill Settings panel Stock going negative = Ask (put back to Yes by the steps)
// Expected:
//   - Prompt appears; Yes keeps qty 3; close/No does not accept qty 3
// spec-hash: ef6af4eee6db5e99
import { test, expect } from '../../lib/fixtures';

test('Negative-stock prompt in Sale Bill - choosing Yes continues, closing it keeps t… → in QA Pharma Distribution → open Sale Bill → Prompt appears; Yes keeps qty 3; close/No does not accept qty 3', { tag: ['@TC_CSAL_081', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_081', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['sale bill Settings panel Stock going negative = Ask'] });
  // Precondition: sale bill Settings panel Stock going negative = Ask
  await app.ensureSetting('sale bill Settings panel Stock going negative = Ask', { optionalEnv: true, note: 'Precondition: sale bill Settings panel Stock going negative = Ask' });
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Stock going negative = Ask
  await app.select('#isGoingtoNegativeStock', 'Ask', { note: 'Stock going negative = Ask' });
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item (stock -2)
  await app.press('Q', { note: 'Type the item (stock -2)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('N');
  await app.press('o');
  await app.press('S');
  await app.press('t');
  await app.press('o');
  await app.press('c');
  await app.press('k');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_NoStock"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch QANEG1 taken, cursor on quantity
  await app.assertVisible('#txt-quantity-0:focus', { note: 'Batch QANEG1 taken, cursor on quantity' });
  await app.press('Control+A');
  // Quantity 3
  await app.press('3');
  await app.press('Enter');
  // Prompt appears
  await app.waitText('Stock going in Negative. Allow?');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="Yes"]');
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()="No"]');
  await app.screenshot('TC_CSAL_081_prompt');
  // No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.sleep(2);
  // No: quantity 3 is not accepted (the line is cleared)
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item (stock -2)
  await app.press('Q', { note: 'Type the item (stock -2)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('N');
  await app.press('o');
  await app.press('S');
  await app.press('t');
  await app.press('o');
  await app.press('c');
  await app.press('k');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_NoStock"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch QANEG1 taken, cursor on quantity
  await app.assertVisible('#txt-quantity-0:focus', { note: 'Batch QANEG1 taken, cursor on quantity' });
  await app.press('Control+A');
  // Quantity 3
  await app.press('3');
  await app.press('Enter');
  // Prompt appears
  await app.waitText('Stock going in Negative. Allow?');
  // Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]');
  // Yes: quantity 3 is kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  await app.screenshot('TC_CSAL_081');
  // Leave the bill (dashboard)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: discard
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // New bill, to put the setting back
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Put it back: Yes
  await app.select('#isGoingtoNegativeStock', 'Yes');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Close the empty bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(3);
});
