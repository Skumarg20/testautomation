// TC_CHEM_032: Opening stock batch already expired at the start of the financial year shows "Batch Expired"
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, opening-stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Opening Balance > Stock > Create -> batch item -> expiry before the FY start date
//   - KB: opening-balance-and-ecommerce.md 2.4 (AlertMsg.ExpiredBatch = 'Batch Expired', GL:19489; batchitem.component.ts:2374-2376)
// Expected:
//   - Alert 'Batch Expired'
// Destructive: yes
// spec-hash: 4a13d498fac41751
import { test, expect } from '../../lib/fixtures';

test('Opening stock batch already expired at the start of the financial year shows "B… → in QA Pharma Distribution → open Dashboard → open Opening Stock → pick QA_OS_EXP → Alert \'Batch Expired\'', { tag: ['@TC_CHEM_032', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_032', createsData: false });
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
  // Batch QA_OS_EXP
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', 'QA_OS_EXP', { optional: true, note: 'Batch QA_OS_EXP' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Expiry 03/26
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '03/26', { optional: true });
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
  await app.screenshot('TC_CHEM_032');
  await app.assertText('Batch Expired');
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
