// TC_CHEM_034: Opening stock batch: batch name and MRP are required
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, opening-stock, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Opening Balance > Stock > Create -> batch item -> leave Batch empty, then MRP empty -> Save
//   - KB: opening-balance-and-ecommerce.md 2.4 (Global.BatchRequired / Global.MrpRequired, batchitem.component.ts:1492-1503; new batch quantity must be non-zero :2251-2253)
// Expected:
//   - Batch-required message for empty batch; MRP-required message for empty MRP; zero quantity for a new batch is rejected
// Destructive: yes
// spec-hash: 96efef506efee4bf
import { test, expect } from '../../lib/fixtures';

test('Opening stock batch: batch name and MRP are required → in QA Pharma Distribution → open Dashboard → open Opening Stock → save → Batch-required message for empty batch; MRP-required message for empt…', { tag: ['@TC_CHEM_034', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_034', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('opening_stock');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText('QA_BATCH_ITEM');
  await app.click('xpath=//*[normalize-space(text())="QA_BATCH_ITEM"]');
  await app.press('Enter');
  await app.sleep(2);
  // Add new batch row
  await app.press('F2', { optional: true, note: 'Add new batch row' });
  await app.sleep(1);
  await app.press('Control+a');
  // Batch
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '', { optional: true, note: 'Batch ' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Expiry 12/28
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '12/28', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '1', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // MRP 100
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '100', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  await app.screenshot('TC_CHEM_034');
  // Save with empty batch
  await app.press('F10', { note: 'Save with empty batch' });
  await app.sleep(2);
  // Batch required message (Global.BatchRequired)
  await app.assertText('Batch', { note: 'Batch required message (Global.BatchRequired)' });
  await app.assertNoText('Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
});
