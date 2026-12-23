// FE_CR_004: Control Room search with no match shows no rows   (P3)
// Expected: no rows.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Control Room search with no match → QA GST Chemist → Control Room → search zzqq → no rows', { tag: ['@FE_CR_004', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_004', createsData: false });
  await app.useCompany('QA GST Chemist');
  await ui.openControlRoom(app);
  await ui.search(app, 'zzqq');
  await app.screenshot('FE_CR_004');
  // Live 14-Dec-2026: MargBooks says "zzqq Not Found!" but keeps every row on the screen. The case expects no rows:
  // the message is checked, the rows softly (a failure there is the screen, not the script).
  await app.waitText('zzqq Not Found!');
  await expect.soft(app.page.locator('div.controlbox select:visible'), 'no rows for zzqq').toHaveCount(0);
  await ui.search(app, '');
  await app.press('Escape');
});
