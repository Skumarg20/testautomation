// TC_SALE_165: Change quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-025 (Ajay row 25)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: add item->change quantity to another
//   - Needs: any trade
//   - Setting: Sale BackDate Billing = No (with Yes, the company baseline of QA Pharma Distribution, a new bill starts on the Date field instead of the party list)
// Expected:
//   - quantity should change accordingly
// spec-hash: 315d0753823ae019
import { test, expect } from '../../lib/fixtures';

test('Change quantity → in QA Pharma Distribution → open Sale Bill → quantity should change accordingly', { tag: ['@TC_SALE_165', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_165', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale BackDate Billing = No'] });
  // Precondition: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No', { optionalEnv: true });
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
  // 5 x 100 = 500
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"500.00")]');
  // Go back to the quantity of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.press('Control+A');
  // Change quantity to 7
  await app.press('7');
  await app.press('Enter');
  // Quantity is now 7
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"7.00")]');
  // Amount recalculated 7 x 100 = 700
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"700.00")]');
  await app.assertText('700.00');
  await app.screenshot('TC_SALE_165');
});
