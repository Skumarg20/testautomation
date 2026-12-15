// TC_CPUR_025: Mode of Payment required in Purchase default is No for every trade
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Data: new company of each trade, Control Room untouched
//   - Manual steps: Control Room > search 'Mode of Payment' -> read 'Mode of Payment required in Purchase'
//   - KB: registry setting 4321 live default ^^^^^^F for all business types
// Expected:
//   - Setting shows No in every trade; the MOP window does not open on purchase save until it is set to Yes
// Destructive: yes
// spec-hash: f35eec731e55fc3f
import { test, expect } from '../../lib/fixtures';

test('Mode of Payment required in Purchase default is No for every trade → in QA Chemist → in QA Pharma Distribution → Setting shows No in every trade; the MOP window does not open on purc…', { tag: ['@TC_CPUR_025', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_025', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Chemist: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Pharma Distribution: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Billing General: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Grocery: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Garment');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Garment: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Mobile Trade: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Computer Hardware: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.useCompany('QA Automobile');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // QA Automobile: default No
  await app.assertSetting('Mode of Payment required in Purchase = No');
  await app.screenshot('TC_CPUR_025');
});
