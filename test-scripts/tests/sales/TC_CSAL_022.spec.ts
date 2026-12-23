// TC_CSAL_022: Line with quantity 0 and free 0 is rejected with '<item> Quantity should be greater than 0'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, negative, validation, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> party -> item QA_Item1 -> Qty 0, Free 0 -> Save
//   - KB: margerpdal/InventoryProcess.cs:552-562
// Expected:
//   - Enter on Qty 0 (Free 0) does not leave the quantity cell
//   - Save (F10) is refused with "Please Remove QA_Item_GST12 Item And Add Again"; nothing is saved
// Destructive: yes
// spec-hash: 180471c6bab27f4e
import { test, expect } from '../../lib/fixtures';

test('Line with quantity 0 and free 0 is rejected with \'<item> Quantity should be gre… → in QA Pharma Distribution → open Sale Bill → save → Enter on Qty 0 (Free 0) does not leave the quantity cell', { tag: ['@TC_CSAL_022', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_022', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 0
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on quantity 0 does not leave the cell
  await app.assertVisible('#txt-quantity-0:focus');
  // Try to save
  await app.press('F10');
  // Save refused for the 0-quantity line
  await app.waitText('Please Remove QA_Item_GST12 Item And Add Again');
  await app.screenshot('TC_CSAL_022');
  // No Mode Of Payment window: nothing saved
  await app.assertNotVisible('#BalanceAdjusted');
  await app.sleep(1);
  // End the grid cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  await app.sleep(1);
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
