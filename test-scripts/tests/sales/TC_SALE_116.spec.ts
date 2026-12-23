// TC_SALE_116: Check last deal is loading properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-042 (Sale checklist row 42)
//   - Group: Discount and scheme
//   - Needs: any trade
//   - Setting: Batch or Item wise Last Deal in Sale = ItemWise
//   - Data: sale bill 0000001 of QA_Party_Debtor (modified twice: Dis1 0 -> 10 -> 15 on line 1)
// Expected:
//   - Last deal opens for the selected party and item and shows the last sale(s) correctly: one row per saved line, with the values the bill has now (date, qty, batch, rate, discount)
// Known issue: yes
// spec-hash: dd5873fd3c33a4a2
import { test, expect } from '../../lib/fixtures';

test('Check last deal is loading properly or not → in QA Pharma Distribution → set Batch or Item wise Last Deal in Sale #1 = It… → Last deal opens for the selected party and item and shows the last sa…', { tag: ['@TC_SALE_116', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_116', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Batch or Item wise Last Deal in Sale = ItemWise'] });
  // Precondition: Batch or Item wise Last Deal in Sale = ItemWise
  await app.ensureSetting('Batch or Item wise Last Deal in Sale = ItemWise', { optionalEnv: true, note: 'Precondition: Batch or Item wise Last Deal in Sale = ItemWise' });
  await app.ensureSetting('Batch or Item wise Last Deal in Sale #1 = ItemWise');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  // Last deal panel opens above the grid
  await app.assertVisible('xpath=//table//th[normalize-space()="Bill Date"]');
  // Last sale of QA_Item_GST12 to QA_Party_Debtor: bill 0000001, qty 7, Dis1 15 (as saved now)
  await app.assertVisible('xpath=//table//tr[td[normalize-space()="0000001"]][td[normalize-space()="7.00"]][td[normalize-space()="15.00"]]');
  // Second line of the same bill: qty 3
  await app.assertVisible('xpath=//table//tr[td[normalize-space()="0000001"]][td[normalize-space()="3.00"]]');
  await app.screenshot('TC_SALE_116');
  // DEFECT CHECK: old version of the line (Dis1 10, before TC_SALE_095 modified it) must not be listed
  await app.assertNotVisible('xpath=//table//tr[td[normalize-space()="0000001"]][td[normalize-space()="7.00"]][td[normalize-space()="10.00"]]');
  // DEFECT CHECK: original version (Dis1 0) must not be listed either
  await app.assertNotVisible('xpath=//table//tr[td[normalize-space()="0000001"]][td[normalize-space()="7.00"]][td[normalize-space()="0.00"]]');
});
