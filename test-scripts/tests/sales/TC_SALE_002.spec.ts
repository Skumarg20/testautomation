// TC_SALE_002: Batch barcode adds the item in Batch-wise mode
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-02
//   - Status: Ported, asserts quantity
//   - Setting: Barcode Required = Batch wise
//   - Data: QA_Item_GST12 batch QAB3 with batch barcode 21110003
// Expected:
//   - Scanning a batch barcode fills the item and its batch on the line without the batch window
//   - The typed quantity is on the line
// spec-hash: f6c8752b509aee88
import { test, expect } from '../../lib/fixtures';

test('Batch barcode adds the item in Batch-wise mode → in QA Chemist → set Barcode Required = Batch wise → open Sale Bill → Scanning a batch barcode fills the item and its batch on the line wit…', { tag: ['@TC_SALE_002', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_002', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Batch wise'] });
  // Precondition: Barcode Required = Batch wise
  await app.ensureSetting('Barcode Required = Batch wise', { optionalEnv: true, note: 'Precondition: Barcode Required = Batch wise' });
  await app.ensureSetting('Barcode Required = Batch wise');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Scan the batch barcode of QA_Item_GST12 batch QAB3
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan the batch barcode of QA_Item_GST12 batch QAB3' });
  await app.press('Enter');
  // Item and its batch QAB3 are filled from the batch barcode (no batch window)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")]', { note: 'Item and its batch QAB3 are filled from the batch barcode (no batch window)' });
  // Quantity 2
  await app.fill('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter');
  // Item on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Quantity 2 on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"2.00")]');
  await app.screenshot('TC_SALE_002');
});
