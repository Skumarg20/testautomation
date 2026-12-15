// TC_SALE_130: Zero quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-048 (Ajay row 48)
//   - Group: GST and tax
//   - Manual steps: add item->put quantity as 0
//   - Needs: any trade
// Expected:
//   - warning should show and further process should not be allowed
// spec-hash: 17ad80a7ca74d56a
import { test, expect } from '../../lib/fixtures';

test('Zero quantity → in QA Pharma Distribution → open Sale Bill → warning should show and further process should not be allowed', { tag: ['@TC_SALE_130', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_130', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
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
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB5"]');
  // Take batch QAB5
  await app.press('Enter', { note: 'Take batch QAB5' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 0
  await app.press('0');
  await app.press('Enter');
  // Warning shown
  await app.waitText('Quantity Should Be Greater Than 0');
  // Cursor stays on quantity: the line cannot go further
  await app.assertVisible('#txt-quantity-0');
  // The line is not counted in the bill
  await app.assertNoText('Total : 1 Product');
  await app.screenshot('TC_SALE_130');
});
