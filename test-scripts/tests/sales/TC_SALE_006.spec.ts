// TC_SALE_006: Near-expiry (NE) batch can be selected
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-06
//   - Status: Ported, asserts quantity
//   - Data: QA_Item_GST12 batch QANE1 expiring 12-2026 (NE)
// Expected:
//   - Near-expiry batch (NE) is listed in the batch window and can be selected
//   - App warns Near Expiry => Expired On <month year>
//   - The line takes the NE batch and the quantity
// spec-hash: 578481c6b9102c2d
import { test, expect } from '../../lib/fixtures';

test('Near-expiry (NE) batch can be selected → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → Near-expiry batch (NE) is listed in the batch window and can be selec…', { tag: ['@TC_SALE_006', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_006', verifiedOn: '2026-11-18', createsData: false });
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
  await app.waitText('QANE1');
  await app.sleep(2);
  // Move down to batch QANE1
  await app.press('ArrowDown', { note: 'Move down to batch QANE1' });
  // Pick the near-expiry batch QANE1 (status NE)
  await app.press('Enter', { note: 'Pick the near-expiry batch QANE1 (status NE)' });
  await app.sleep(2);
  // App warns: Near Expiry => Expired On Dec 2026
  await app.waitText('Near Expiry');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 batchLinkID shows QANE1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QANE1")])[1]');
  // Line 1 unitToEnteredValue shows 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"1.00")])[1]');
  await app.screenshot('TC_SALE_006');
});
