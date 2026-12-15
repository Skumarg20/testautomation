// FE_CR_005: A setting changed in the Control Room shows in the Create Item settings popup, and a change in the
//   popup shows in the Control Room   (P1, Functional)
// Expected: the popup shows Yes after the Control Room save; after the popup change and reload the Control Room shows
//   No. Other item settings in the popup keep their values.   Review: Proper.   Known bug: MBC-4423 ('Agency subgroup
//   required' not saved from Control Room (Esc) and not synced when changed from the module).
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
// Live: the setting is in Master > Company (Agency) > Create > gear 'Agency Setting' > 'Subgroup Required ?'
//   (select#subgroup); "other settings keep their values" is checked on its Rename field.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Control Room and Create Item settings stay in step → QA GST Chemist → Control Room Agency subgroup required? No → Yes → Save → Company (Agency) Create settings shows Yes → set No in the popup → reload → Control Room shows No', { tag: ['@FE_CR_005', '@p1', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_005', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Agency subgroup required? = No');
  await ui.openControlRoom(app);
  await ui.setAndSave(app, 'select#ddl7033', 'Agency subgroup required?', 'Yes', 'FE_CR_005_saved');
  // The setting lives in the Agency (Company) master's own settings ("Subgroup Required ?" in its "Agency Setting"
  // window; code: ContRoomSettingAgency isSubGroup, 'Subgroup Required? - Agency Master'). The Create Item gear
  // ("Item Setting") has no such field (live 14-Dec-2026), so the case's "Item > Create" is read as the item
  // Company (Agency) master > Create.
  await app.goto('/agency-master/action/create');
  await app.waitText('Create Company');
  await app.sleep(3);
  await app.click('#aControlRoomSetting');
  await app.waitText('Agency Setting');
  await app.sleep(1);
  const rename = await app.page.locator("xpath=//*[normalize-space()='Rename :']/following::input[1]").first().inputValue();
  expect(await ui.shown(app.page, 'select#subgroup'), 'the popup shows the Control Room value').toBe('Yes');
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(1);
  await app.formSetting('Subgroup Required ? = No');      // closing the popup saves
  ui.changedInUi(app, 'Agency subgroup required?', 'No');
  await app.click('#aControlRoomSetting');
  await app.waitText('Agency Setting');
  expect(await app.page.locator("xpath=//*[normalize-space()='Rename :']/following::input[1]").first().inputValue(), 'other settings keep their values').toBe(rename);
  await app.click('button.itemcontrolClose >> visible=true');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.reload();
  await app.sleep(6);
  await ui.openControlRoom(app);
  const now = await ui.shown(app.page, 'select#ddl7033');
  ui.changedInUi(app, 'Agency subgroup required?', now);
  expect(now, 'the Control Room shows the popup change').toBe('No');
});
