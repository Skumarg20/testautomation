// TC_SALE_217: Batch selection
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-027 (Ajay row 27)
//   - Group: Batch and expiry
//   - Manual steps: select item with multiple batches in the grid
//   - Needs: chemist account
// Expected:
//   - batch grid should appear with all batches
// spec-hash: 482edf63b67ee4fc
import { test, expect } from '../../lib/fixtures';

test('Batch selection → in QA Chemist → open Sale Bill → pick QA_Item_GST12 → batch grid should appear with all batches', { tag: ['@TC_SALE_217', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_217', verifiedOn: '2026-11-18', createsData: false });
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
  // Selecting an item that has several batches opens the batch window
  await app.waitText('Closing Qty.', { note: 'Selecting an item that has several batches opens the batch window' });
  await app.sleep(2);
  // Batch QAB1 listed
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { note: 'Batch QAB1 listed' });
  // Batch QANE1 listed
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QANE1"]', { note: 'Batch QANE1 listed' });
  // Batch QAB2 listed
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB2"]', { note: 'Batch QAB2 listed' });
  // Batch QAB3 listed
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB3"]', { note: 'Batch QAB3 listed' });
  await app.assertText('Closing Qty.');
  await app.assertText('Exp. Date');
  await app.screenshot('TC_SALE_217');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // Clear the line
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  // App asks: exit this voucher without saving?
  await app.waitText('without saving');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(3);
});
