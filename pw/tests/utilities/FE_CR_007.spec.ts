// FE_CR_007: Dashboard Settings lists Control Room and User Access & Privileges with Configure   (P3)
// Expected: both Configure buttons.   Review: none given (no Proper / Not Proper / Issue).
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Dashboard Setting lists its cards → QA GST Chemist → Dashboard → Settings gear → Control Room and User Access & Privileges each have Configure', { tag: ['@FE_CR_007', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_007', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('#aControlRoomSetting');
  await app.waitText('Dashboard Setting');
  await app.assertVisible(ui.CONFIGURE);
  await app.assertVisible('xpath=//*[normalize-space()="User Access & Privileges"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]');
  await app.screenshot('FE_CR_007');
  await app.press('Escape');
});
