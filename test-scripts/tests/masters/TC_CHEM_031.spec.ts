// TC_CHEM_031: Opening stock batch: MFG date before 01-01-1901 is rejected
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:chemist, trade:pharma, mfg-date, boundary, opening-stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Opening Balance > Stock > Create -> batch item -> Mfg date 12/1900
//   - KB: opening-balance-and-ecommerce.md 2.4 (Global.InvalidMfgData when mfg < 1901-01-01, batchitem.component.ts:2260-2287)
// Expected:
//   - Invalid MFG date message; row not saved
// Destructive: yes
// spec-hash: 20762a928bf3827f
import { test, expect } from '../../lib/fixtures';

test('Opening stock batch: MFG date before 01-01-1901 is rejected → in QA Pharma Distribution → open Dashboard → open Opening Stock → pick QA_OS_MFG → Invalid MFG date message; row not saved', { tag: ['@TC_CHEM_031', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_031', createsData: false });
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
  // Batch QA_OS_MFG
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', 'QA_OS_MFG', { optional: true, note: 'Batch QA_OS_MFG' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Mfg 12/1900
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '12/1900', { optional: true });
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
  await app.press('Control+a');
  // Purchase Rate 70
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '70', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  await app.screenshot('TC_CHEM_031');
  // Row not saved (InvalidMfgData)
  await app.assertNoText('QA_OS_MFG');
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
