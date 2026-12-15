// FE_CR_009: Show Internet Speed = No removes the header speed widget after the save; Yes brings it back   (P3)
// Expected: with No the header shows no speed widget and no slow-internet banner; after restoring Yes the widget is
//   back.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Show Internet Speed hides the header speed → QA GST Chemist → header shows Mb/s → Control Room Show Internet Speed Yes → No → Save → OK → no speed widget → restore Yes → widget back', { tag: ['@FE_CR_009', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_009', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Show Internet Speed = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  await expect(app.page.locator(ui.SPEED).first(), 'the Mb/s widget is in the header').toBeVisible();
  await ui.openControlRoom(app);
  await ui.setAndSave(app, 'select#ddl4193', 'Show Internet Speed', 'No');
  await app.press('Alt+H');
  await app.sleep(3);
  await app.screenshot('FE_CR_009_no_speed');
  await expect(app.page.locator(ui.SPEED), 'no speed widget').toHaveCount(0);
  await app.assertNoText('slow internet');
  await ui.openControlRoom(app);
  await ui.setAndSave(app, 'select#ddl4193', 'Show Internet Speed', 'Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  await expect(app.page.locator(ui.SPEED).first(), 'the widget is back').toBeVisible();
});
