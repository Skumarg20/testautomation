// TC_CSAL_016: Changing a Control Room setting shows 'page need to refresh' alert before it takes effect
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, passed
// Preconditions:
//   - Manual steps: Settings > Control Room > Configure -> change 'Round off Required in Sale?' -> Esc -> Save
//   - KB: careportal:306258
//   - Restore the original value afterwards
// Expected:
//   - Save Changes ? alert, then Changes in control room setting, page need to refresh. alert with OK
//   - After OK the app reloads and uses the new value (Control Room reads it back)
// Destructive: yes
// spec-hash: dfe2c0a45550070e
import { test, expect } from '../../lib/fixtures';

test('Changing a Control Room setting shows \'page need to refresh\' alert before it ta… → in QA Computer Hardware → Save Changes ? alert, then Changes in control room setting, page need…', { tag: ['@TC_CSAL_016', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_016', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
  // Value before
  await app.ensureSetting('Round off Required in Sale? = Auto');
  await app.press('Alt+H');
  await app.sleep(3);
  // Settings (header)
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]');
  await app.waitText('Control Room');
  // Round off Required in Sale?
  await app.assertVisible('select#ddl5097');
  await app.sleep(2);
  // Round off Required in Sale? = Upper
  await app.select('select#ddl5097', 'Upper');
  await app.sleep(1);
  // Esc
  await app.press('Escape');
  // 'Save Changes ?' alert
  await app.waitText('Save Changes ?');
  // Save
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { insideModal: true });
  // Refresh alert with OK
  await app.waitText('Changes in control room setting, page need to refresh.');
  await app.screenshot('TC_CSAL_016');
  // OK
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
  // App reloads
  await app.sleep(8);
  // New value saved
  await app.assertSetting('Round off Required in Sale? = Upper');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(3);
    // Settings (header)
    await app.click('#aControlRoomSetting');
    await app.sleep(2);
    // Control Room > Configure
    await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]');
    await app.waitText('Control Room');
    // Round off Required in Sale?
    await app.assertVisible('select#ddl5097');
    await app.sleep(2);
    // Round off Required in Sale? = Auto
    await app.select('select#ddl5097', 'Auto');
    await app.sleep(1);
    // Esc
    await app.press('Escape');
    // 'Save Changes ?' alert
    await app.waitText('Save Changes ?');
    // Save
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { insideModal: true });
    // Refresh alert with OK
    await app.waitText('Changes in control room setting, page need to refresh.');
    // OK
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
    // App reloads
    await app.sleep(8);
    // Put back (as found)
    await app.assertSetting('Round off Required in Sale? = Auto');
  });
});
