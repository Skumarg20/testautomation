// FE_CR_013: Super admin opens the Control Room by direct URL and the rows load   (P2)
// Expected: URL stays, the Control Room renders with its tabs and rows (ControlRoom/AllConfig answered); Esc closes
//   without a 'Save Changes' alert.   Review: Proper.   Live: Esc with nothing changed goes to /dashboard.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Control Room by direct URL → QA GST Chemist → /mstr/margsetup-controlroom → rows and tabs load (ControlRoom/AllConfig) → Esc closes without Save Changes', { tag: ['@FE_CR_013', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_013', createsData: false });
  await app.useCompany('QA GST Chemist');
  const page = app.page;
  const all = page.waitForResponse((r) => /ControlRoom\/AllConfig/i.test(r.url()), { timeout: 60000 });
  await app.goto('/mstr/margsetup-controlroom');
  const res = await all;
  expect(res.ok(), 'ControlRoom/AllConfig answered').toBe(true);
  await app.assertVisible('select#ddl5097');
  expect(page.url(), 'the URL stays').toContain('/mstr/margsetup-controlroom');
  for (const t of ['All Options', 'General', 'Transaction']) await app.assertVisible(`xpath=//a[normalize-space()="${t}"]`);
  expect(await page.locator('div.controlbox select').count(), 'rows').toBeGreaterThan(50);
  await app.screenshot('FE_CR_013');
  await app.press('Escape');
  await app.sleep(2);
  await app.assertNoText('Save Changes ?');
});
