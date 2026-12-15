// TC_SALE_025: Batch stock validation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-068 (Ajay row 68)
//   - Group: Stock effect
//   - Manual steps: Select batch having insufficient stock
//   - Needs: chemist account
// Expected:
//   - Appropriate stock warning should appear: the app shows Stock Going In Negative! when the quantity is more than the batch stock
// spec-hash: f1afe33dc19bbc87
import { test, expect } from '../../lib/fixtures';

test('Batch stock validation → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → Appropriate stock warning should appear: the app shows Stock Going In…', { tag: ['@TC_SALE_025', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_025', verifiedOn: '2026-11-18', createsData: false });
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
  await app.waitText('QAB3');
  await app.sleep(2);
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Move down to batch QAB3
  await app.press('ArrowDown', { note: 'Move down to batch QAB3' });
  // Pick batch QAB3
  await app.press('Enter', { note: 'Pick batch QAB3' });
  await app.sleep(2);
  // Quantity 5000, more than the 50 in batch QAB3
  await app.fill('#txt-unitToEnteredValue-0', '5000', { note: 'Quantity 5000, more than the 50 in batch QAB3' });
  await app.press('Enter');
  // App warns the batch stock is not enough
  await app.waitText('Stock Going In Negative', { note: 'App warns the batch stock is not enough' });
  await app.screenshot('TC_SALE_025');
});
