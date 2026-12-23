// TC_SALE_172: Duplicate item in bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-065 (Ajay row 65)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add same item twice
//   - Needs: any trade
// Expected:
//   - System should merge/add separate row according to configuration
// spec-hash: a7566d8cac54c7df
import { test, expect } from '../../lib/fixtures';

test('Duplicate item in bill → in QA Pharma Distribution → set Item merge in sale = No → open Sale Bill → System should merge/add separate row according to configuration', { tag: ['@TC_SALE_172', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_172', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Configuration: repeated items are not merged
  await app.ensureSetting('Item merge in sale = No');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(2);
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
  await app.sleep(1);
  // Take the item
  await app.press('Enter');
  await app.sleep(2.5);
  // Batch window: take the first batch (if the batch was filled already, this only re-checks the quantity)
  await app.press('Enter', { note: 'Batch window: take the first batch (if the batch was filled already, this only re-checks the quantity)' });
  await app.sleep(2);
  // Second Enter in case the batch window was still loading
  await app.press('Enter', { note: 'Second Enter in case the batch window was still loading' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 5
  await app.press('5');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Add the same item again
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
  await app.sleep(1);
  // Take the item
  await app.press('Enter');
  await app.sleep(2.5);
  // Batch window: take the first batch (if the batch was filled already, this only re-checks the quantity)
  await app.press('Enter', { note: 'Batch window: take the first batch (if the batch was filled already, this only re-checks the quantity)' });
  await app.sleep(2);
  // Second Enter in case the batch window was still loading
  await app.press('Enter', { note: 'Second Enter in case the batch window was still loading' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-1');
  await app.press('Control+A');
  // Quantity 3
  await app.press('3');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Item merge in sale = No: the repeated item is a separate row
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // First row unchanged (not merged)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"5.00")]');
  await app.screenshot('TC_SALE_172');
});
