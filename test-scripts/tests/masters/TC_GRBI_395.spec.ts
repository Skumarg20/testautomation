// TC_GRBI_395: Salt master is not used in a grocery company (Control Room 'Salt Master' = No)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room 'Salt Master' (id 5) = No (grocery default F^^^Salt^^^N)
//   - Manual steps: Master > Inventory Master > Item -> Create; look for the Salt field; look for Salt in the master menu
//   - KB: registry setting 5 Salt Master (migrationXml businesstype 17 raw F^^^Salt^^^N)
//   - Open question: does Salt = No hide the item-master Salt field and the Salt menu, or only stop asking it? Re-check 2026-11-17: careportal:296645 says Salt (medicine composition) is enabled per item via Create Item > Settings > 'Salt Required ?'; live Billing crawl Salt Master (select#ddl10005) = No; menu effect not stated.
// Expected:
//   - Salt is not asked in the item master of a grocery company
// Destructive: yes
// spec-hash: 6c5933c79ea213c3
import { test, expect } from '../../lib/fixtures';

test('Salt master is not used in a grocery company (Control Room \'Salt Master\' = No) → in QA Grocery → Salt is not asked in the item master of a grocery company', { tag: ['@TC_GRBI_395', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_395', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Control Room \'Salt Master = No'] });
  // Precondition: Control Room 'Salt Master = No
  await app.ensureSetting('Control Room \'Salt Master = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Grocery default; not changed
  await app.assertSetting('Salt Master = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // No Salt field on Create Item
  await app.assertNotVisible('#salt');
  await app.assertNotVisible('xpath=//label[normalize-space()="Salt"]');
  await app.screenshot('TC_GRBI_395');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
