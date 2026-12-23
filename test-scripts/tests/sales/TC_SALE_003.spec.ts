// TC_SALE_003: Batch barcode in Master-wise mode
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-03
//   - Status: QUESTION: original swallowed the failure
//   - Setting: Barcode Required = Master wise for the test (steps restore Batch wise)
//   - Data: batch barcode 21110003 on QA_Item_GST12 batch QAB3
// Expected:
//   - With Barcode Required = Master wise a batch barcode is not recognised: alert Barcode Not Available
//   - No item is added to the bill
// Destructive: yes
// spec-hash: 38c27bcc473a96af
import { test, expect } from '../../lib/fixtures';

test('Batch barcode in Master-wise mode → in QA Chemist → set Barcode Required = Master wise → open Sale Bill → With Barcode Required = Master wise a batch barcode is not recognised…', { tag: ['@TC_SALE_003', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_003', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Master wise for the test'] });
  // Precondition: Barcode Required = Master wise for the test
  await app.ensureSetting('Barcode Required = Master wise for the test', { optionalEnv: true });
  await app.setSetting('Barcode Required = Master wise');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan the BATCH barcode of QA_Item_GST12 batch QAB3
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan the BATCH barcode of QA_Item_GST12 batch QAB3' });
  await app.press('Enter');
  // Master-wise mode does not know batch barcodes
  await app.waitText('Barcode Not Available', { note: 'Master-wise mode does not know batch barcodes' });
  await app.screenshot('TC_SALE_003');
  // OK
  await app.click('#btnYes', { insideModal: true });
  // No item was added
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item")])[1]');
  // Close the bill
  await app.press('Escape');
  // App asks: exit this voucher without saving?
  await app.waitText('without saving');
  // Leave the unsaved bill; back to the dashboard
  await app.clickText('Yes', { insideModal: true });
  // Put the company setting back
  await app.setSetting('Barcode Required = Batch wise');
});
