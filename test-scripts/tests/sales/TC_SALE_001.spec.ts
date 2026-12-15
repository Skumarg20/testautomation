// TC_SALE_001: Master barcode adds the item and quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-01
//   - Status: Ported, asserts quantity
//   - Setting: Barcode Required = Master wise
//   - Data: QA_Item_GST12 with master barcode 11110001 and stock in batch QAB1 (purchase QA-P1)
// Expected:
//   - Scanning the item master barcode fills the item on the line and, after the batch is picked, the typed quantity (3) is shown in Unit-1
// spec-hash: d201acf8b9ff366d
import { test, expect } from '../../lib/fixtures';

test('Master barcode adds the item and quantity → in QA Chemist → set Barcode Required = Master wise → open Sale Bill → Scanning the item master barcode fills the item on the line and, afte…', { tag: ['@TC_SALE_001', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_001', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Master wise'] });
  // Precondition: Barcode Required = Master wise
  await app.ensureSetting('Barcode Required = Master wise', { optionalEnv: true });
  await app.ensureSetting('Barcode Required = Master wise');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Scan the master barcode of QA_Item_GST12
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  // Batch window opens
  await app.waitText('Select Batch', { note: 'Batch window opens' });
  // Take the first batch (QAB1)
  await app.press('Enter', { note: 'Take the first batch (QAB1)' });
  // Quantity 3
  await app.fill('#txt-unitToEnteredValue-0', '3');
  await app.press('Enter');
  // Item filled from the barcode
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Quantity 3 on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"3.00")]');
  await app.screenshot('TC_SALE_001');
});
