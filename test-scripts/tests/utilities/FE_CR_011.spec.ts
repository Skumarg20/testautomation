// FE_CR_011: Open Control Room > SMS Settings   (P3)
// Expected: the window opens.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
// The tab is in the Control Room's left list (live: <a id="..">SMS Settings</a>). Live: the tab opens its panel (title + 'External SMS Providers').
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Open the SMS Settings tab → QA GST Chemist → Control Room → SMS Settings → its window opens', { tag: ['@FE_CR_011', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_011', createsData: false });
  await app.useCompany('QA GST Chemist');
  await ui.openControlRoom(app);
  await app.click('xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="SMS Settings"]');
  await app.sleep(3);
  await app.screenshot('FE_CR_011_SMS');
  const page = app.page;
  // live: the tab's panel has its title and its own content ('External SMS Providers')
  await app.assertVisible('xpath=//*[not(self::a)][normalize-space()="SMS Settings"]');
  await app.waitText('External SMS Providers');
  await app.assertNoText('Something went wrong');
  for (let i = 0; i < 2 && (await page.locator('ngb-modal-window').count()); i++) await app.press('Escape');
  await app.press('Escape');
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
});
