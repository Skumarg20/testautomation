// TC_SALE_021: Negative stock allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-045 (Ajay row 45)
//   - Group: Stock effect
//   - Manual steps: allow negative stock->add item with 0 or neg stock
//   - Needs: any trade
//   - Setting: Stock Negative Allowed = Yes (Sale bill Set Transaction Preferences)
//   - Data: QA_Item_NoStock (no purchase), batch QANEG1 created in sale bill 0000001
// Expected:
//   - item should add in the grid
// spec-hash: ffccfcade4c80378
import { test, expect } from '../../lib/fixtures';

test('Negative stock allowed → in QA Pharma Distribution → open Sale Bill → item should add in the grid', { tag: ['@TC_SALE_021', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_021', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Stock Negative Allowed = Yes'] });
  // Precondition: Stock Negative Allowed = Yes
  await app.ensureSetting('Stock Negative Allowed = Yes', { optionalEnv: true, note: 'Precondition: Stock Negative Allowed = Yes' });
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_NoStock (never purchased; its only batch QANEG1 is at -2)
  await app.press('Q', { note: 'Type QA_Item_NoStock (never purchased; its only batch QANEG1 is at -2)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_NoStock"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QANEG1"]');
  // Take batch QANEG1
  await app.press('Enter', { note: 'Take batch QANEG1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+A');
  // Rate 100 (new batch has no rate)
  await app.press('1', { note: 'Rate 100 (new batch has no rate)' });
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Item with zero stock is in the grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]', { note: 'Item with zero stock is in the grid' });
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Line amount 2 x 100
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.assertText('Total : 1 Product');
  await app.screenshot('TC_SALE_021');
});
