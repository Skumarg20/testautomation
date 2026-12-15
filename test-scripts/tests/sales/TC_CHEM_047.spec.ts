// TC_CHEM_047: Add a new batch during sale is not allowed for a batch item without stock (batch must exist)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, batch, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_BATCH_ITEM
//   - Manual steps: Sale > Bill -> QA_BATCH_ITEM -> type a batch name that does not exist (QA_NEWB)
//   - Open question: whether sale allows creating a batch on the fly when negative stock is off (library has 'Add new batch during sale' without an expected result). Re-check 2026-11-17: only current code behaviour found - shared-module components-d-placeholders-and-inventory.md 4.1 (BatchPlaceHolder enters batch-creation mode only when checkStockNegativeAllowed() or the document is a Sale Return); no doc states the intended rule
// Expected:
//   - With negative stock off the unknown batch is not accepted
// Destructive: yes
// spec-hash: 3a7a9c7ca1296b35
import { test, expect } from '../../lib/fixtures';

test('Add a new batch during sale is not allowed for a batch item without stock (batc… → in QA Pharma Distribution → open Sale Bill → With negative stock off the unknown batch is not accepted', { tag: ['@TC_CHEM_047', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_047', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('sale_bill');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { optional: true });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_BATCH_ITEM', { insideModal: true });
  await app.waitText('QA_BATCH_ITEM');
  await app.press('Enter');
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('N');
  await app.press('E');
  await app.press('W');
  await app.press('B');
  await app.press('Enter');
  await app.sleep(2);
  // QA_NEWB not accepted on the row
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_NEWB")])[1]');
  await app.screenshot('TC_CHEM_047');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
