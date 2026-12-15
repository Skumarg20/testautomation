// TC_GARM_029: Create Item in a Garment company has no Salt field
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:garment, masters, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Item (+) in a fresh Garment company (read only)
//   - KB: registry:setting:5 Salt Master (byBusinessType 8 = F^^^Salt^^^N); TC_MCAU_008 covers the setting default
// Expected:
//   - No Salt / composition field on Create Item
// Destructive: yes
// spec-hash: 615323662aaf287b
import { test, expect } from '../../lib/fixtures';

test('Create Item in a Garment company has no Salt field → in QA Garment → No Salt / composition field on Create Item', { tag: ['@TC_GARM_029', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_029', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // No Salt field
  await app.assertNotVisible('#salt');
  await app.assertNotVisible('xpath=//label[starts-with(normalize-space(.),"Salt")]');
  await app.click('xpath=//label[contains(normalize-space(.),"Advance Info")]', { optional: true });
  await app.sleep(2);
  // Not in Advance Info either
  await app.assertNotVisible('#salt');
  await app.screenshot('TC_GARM_029');
  await app.cleanup(async () => {
    // Esc Close the form without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
