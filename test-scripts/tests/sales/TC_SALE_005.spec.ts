// TC_SALE_005: Multi-batch item shows the batch window and a batch can be picked
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-05
//   - Status: Ported, asserts quantity
//   - Data: QA_Item_GST12 with batches QAB1, QANE1, QAB2, QAB3 (FIFO order in the batch window)
// Expected:
//   - Picking an item with several batches opens the batch window listing the batches
//   - The chosen batch and the typed quantity are on the line
// spec-hash: 1fca1f96d31da6a1
import { test, expect } from '../../lib/fixtures';

test('Multi-batch item shows the batch window and a batch can be picked → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → Picking an item with several batches opens the batch window listing t…', { tag: ['@TC_SALE_005', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_005', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 from the item list
  await app.clickText('QA_Item_GST12', { insideModal: true, note: 'Pick QA_Item_GST12 from the item list' });
  // The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)
  await app.waitText('Closing Qty.', { note: 'The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)' });
  await app.waitText('QAB2');
  await app.sleep(2);
  // Move down to batch QAB2
  await app.press('ArrowDown', { note: 'Move down to batch QAB2' });
  // Move down to batch QAB2
  await app.press('ArrowDown', { note: 'Move down to batch QAB2' });
  // Several batches listed; pick QAB2
  await app.press('Enter', { note: 'Several batches listed; pick QAB2' });
  await app.sleep(2);
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB2
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB2")])[1]');
  // Line 1 unitToEnteredValue shows 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"1.00")])[1]');
  await app.screenshot('TC_SALE_005');
});
