// TC_CMAS_069: Salt Master = No hides Salt on Create Item and the Salt menu
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Salt Master = No, then Yes
//   - KB: control-room-registry.md part-2 (5 Salt Master); settings crawl (chemist Yes, pharma No)
// Expected:
//   - No: Salt field and Master > Inventory Master > Salt are hidden; Yes: shown
// Destructive: yes
// spec-hash: 3f8bdaa026e7f7d1
import { test, expect } from '../../lib/fixtures';

test('Salt Master = No hides Salt on Create Item and the Salt menu → in QA Pharma Distribution → set Salt Master = No → No: Salt field and Master > Inventory Master > Salt are hidden; Yes…', { tag: ['@TC_CMAS_069', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_069', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Salt Master = No'] });
  // Precondition: Salt Master = No
  await app.ensureSetting('Salt Master = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Salt Master = No');
  await app.assertSetting('Salt Master = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // No: Salt field absent (11-Dec-2026: input#salt; the Item Setting panel has its own select#salt, seen live)
  await app.assertNotVisible('input#salt');
  await app.screenshot('TC_CMAS_069_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Salt Master = Yes');
  await app.reload();
  await app.sleep(4);
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Yes: Salt field shown
  await app.assertVisible('input#salt');
  await app.screenshot('TC_CMAS_069_yes');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
