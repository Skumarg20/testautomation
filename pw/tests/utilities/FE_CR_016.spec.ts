// FE_CR_016: Control Room Counter Sale tab shows its nine counter sale options   (P3)
// Expected: nine options listed.   Review: Proper; Issue: "No path to the Counter Sale tab, and it was not visible
//   in the screenshot" -> path written out: Settings gear > Control Room > Configure > 'Counter Sale' in the left tab
//   list (the last tab; live in QA GST Chemist), with Counter Sale = Yes first.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
// TODO live: whether the nine options are rows (select) or a Configure window's fields; counted as visible row selects.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Counter Sale tab lists nine options → QA GST Chemist, Counter Sale = Yes → Settings > Control Room > Configure → Counter Sale tab (last in the left list) → nine counter sale options', { tag: ['@FE_CR_016', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_016', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Counter Sale = Yes');
  await ui.openControlRoom(app);
  await app.click('xpath=//a[normalize-space()="Counter Sale" and not(starts-with(@id,"menu"))]');   // the tab, not the side menu's Counter Sale
  await app.sleep(3);
  await app.screenshot('FE_CR_016');
  const n = await app.page.locator('div.controlbox select:visible, div.controlbox input[type=checkbox]:visible').count();
  expect(n, 'nine counter sale options').toBe(9);
  await app.press('Escape');
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
});
