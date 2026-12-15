// TC_CMAS_231: Search a setting in Control Room, change it, Esc and Save
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: trade:all, settings, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: CHEMIST AUTOMATION (AGENT); back up and restore the setting
//   - Manual steps: Settings icon -> Control Room -> Configure -> search 'Item Opening' -> Yes -> Esc -> 'Save Changes ?' -> Save -> Ok
//   - KB: careportal:308279
//   - QA GST Chemist replaces CHEMIST AUTOMATION (AGENT). The library first sets Item Opening = No (recorded, put back to Yes after the test) so the UI change is No -> Yes
// Expected:
//   - 'Save Changes ?' then 'Changes in control room setting, the page needs to refresh'; after Ok the page reloads and the setting is Yes
// Sources: TC_CSAL_016 (passed: same Save Changes / refresh / OK flow), backend/knowledge/control_room.yaml (Item Opening select#ddl4334, qa all Yes); careportal:308279
import { test, expect } from '../../lib/fixtures';

test('Change a setting in Control Room → QA GST Chemist (Item Opening = No first) → Settings > Control Room > Configure → search Item Opening → Yes → Esc → "Save Changes ?" → Save → "Changes in control room setting, page need to refresh." → OK → Item Opening = Yes', { tag: ['@TC_CMAS_231', '@p1', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_231', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Item Opening = No');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Settings (header) > Control Room > Configure
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]');
  await app.waitText('Control Room');
  await app.sleep(3);
  await app.fill('#controlRoomSearchField', 'Item Opening');
  await app.sleep(2);
  await app.assertVisible('select#ddl4334');
  await app.select('select#ddl4334', 'Yes');
  await app.press('Escape');
  await app.waitText('Save Changes ?');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { insideModal: true });
  await app.waitText('Changes in control room setting, page need to refresh.');
  await app.screenshot('TC_CMAS_231');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
  await app.sleep(5);
  // After the reload the setting is Yes
  await app.assertSetting('Item Opening = Yes');
});
