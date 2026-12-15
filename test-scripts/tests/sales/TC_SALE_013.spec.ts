// TC_SALE_013: Negative quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-13
//   - Status: QUESTION: no expectation in the original
// Expected:
//   - With default settings a negative quantity is refused with the message Quantity Should Be Greater Than 0!
//   - The cursor stays on the quantity cell
// spec-hash: 6c2b27ebf28ec970
import { test, expect } from '../../lib/fixtures';

test('Negative quantity → in QA Chemist → open Sale Bill → pick QA_Item_GST5 → With default settings a negative quantity is refused with the message…', { tag: ['@TC_SALE_013', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_013', verifiedOn: '2026-11-18', createsData: false });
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
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 from the item list
  await app.clickText('QA_Item_GST5', { insideModal: true, note: 'Pick QA_Item_GST5 from the item list' });
  // The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)
  await app.waitText('Closing Qty.', { note: 'The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)' });
  await app.waitText('QAC1');
  await app.sleep(2);
  // Take the only batch QAC1
  await app.press('Enter', { note: 'Take the only batch QAC1' });
  await app.sleep(2);
  // Quantity -1
  await app.fill('#txt-unitToEnteredValue-0', '-1');
  await app.press('Enter');
  // App refuses the quantity
  await app.waitText('Quantity Should Be Greater Than 0');
  // Cursor stays on the quantity of line 1
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.screenshot('TC_SALE_013');
});
