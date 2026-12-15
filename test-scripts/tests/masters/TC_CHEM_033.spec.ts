// TC_CHEM_033: Opening stock batch within near-expiry days shows "Near Expiry => Expired on :"
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, opening-stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Near Expired Items on Billing = '1'; Near Expiry Days = 90
//   - Manual steps: Opening Balance > Stock -> batch item -> expiry within 90 days of the FY start
//   - KB: opening-balance-and-ecommerce.md 2.4 (AlertMsg.NearExbatch = 'Near Expiry => Expired on :' GL:19490 when nearExpiredItemsonBilling == '1')
// Expected:
//   - Alert 'Near Expiry => Expired on : <date>'
// Destructive: yes
// spec-hash: 050facbbe7f74363
import { test, expect } from '../../lib/fixtures';

test('Opening stock batch within near-expiry days shows "Near Expiry => Expired on :" → in QA Pharma Distribution → open Dashboard → open Opening Stock → Alert \'Near Expiry => Expired on : <date>\'', { tag: ['@TC_CHEM_033', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_033', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Near Expired Items on Billing = \'1\'', 'Near Expiry Days = 90'] });
  // Precondition: Near Expired Items on Billing = '1'
  await app.ensureSetting('Near Expired Items on Billing = \'1\'', { optionalEnv: true });
  // Precondition: Near Expiry Days = 90
  await app.ensureSetting('Near Expiry Days = 90', { optionalEnv: true });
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
  // Batch QA_OS_NE
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', 'QA_OS_NE', { optional: true, note: 'Batch QA_OS_NE' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Expiry 05/26
  await app.fill('xpath=(//ngb-modal-window//input[not(@type=\'checkbox\')])[last()]', '05/26', { optional: true });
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
  await app.screenshot('TC_CHEM_033');
  await app.assertText('Near Expiry => Expired on');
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
