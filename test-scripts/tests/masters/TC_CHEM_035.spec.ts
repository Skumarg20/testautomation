// TC_CHEM_035: Opening stock batch: purchase rate above MRP rejected when Control Room 4163 = No
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, mrp, opening-stock, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: CR 4163 'Billing rate greater then M.R.P on purchase' = No (Chemist crawl shows Yes, Pharma shows No)
//   - Data: MRP 100, purchase rate 120
//   - KB: opening-balance-and-ecommerce.md 2.4 (purchase rate > MRP (MRP > 1), CR 4163 = F -> Global.PurchaseRateValidate, batchitem.component.ts:2085-2100)
// Expected:
//   - Purchase-rate validation message; row not accepted. With CR 4163 = Yes the row is accepted
// Destructive: yes
// spec-hash: 282d2999ead4d4e8
import { test, expect } from '../../lib/fixtures';

test('Opening stock batch: purchase rate above MRP rejected when Control Room 4163 =… → in QA Pharma Distribution → open Dashboard → Purchase-rate validation message; row not accepted. With CR 4163 = Ye…', { tag: ['@TC_CHEM_035', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_035', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['CR 4163 \'Billing rate greater then M.R.P on purchase = No'] });
  // Precondition: CR 4163 'Billing rate greater then M.R.P on purchase = No
  await app.ensureSetting('CR 4163 \'Billing rate greater then M.R.P on purchase = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertSetting('Billing rate greater then M.R.P on purchase = No');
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
  // Batch QA_OS_MRP
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', 'QA_OS_MRP', { optional: true, note: 'Batch QA_OS_MRP' });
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
  // Purchase Rate 120
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '120', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.sleep(1);
  await app.screenshot('TC_CHEM_035');
  await app.assertNoText('Saved Successfully');
  // PurchaseRateValidate message
  await app.assertVisible('xpath=//*[contains(@class,\'toast\') or contains(@class,\'swal2\') or contains(@class,\'modal-body\')]');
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
