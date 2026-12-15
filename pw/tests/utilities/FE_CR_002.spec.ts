// FE_CR_002: Find a setting with the search box, change it, Esc and Save: only that setting changes   (P2, Functional)
// Expected: after reload select#ddl4334 = No; select#ddl4193 still Yes and select#ddl5097 still Auto. Clearing the
//   search shows all rows again.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Search then save one setting → QA GST Chemist → Control Room → search Item Opening → Yes → No → Esc → Save → OK → Item Opening No, Show Internet Speed still Yes, Round off still Auto → clear search shows all rows', { tag: ['@FE_CR_002', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_002', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Item Opening = Yes');
  await app.ensureSetting('Show Internet Speed = Yes');
  await app.ensureSetting('Round off Required in Sale? = Auto');
  await ui.openControlRoom(app);
  const all = await app.page.locator('div.controlbox select:visible').count();
  await ui.search(app, 'Item Opening');
  await app.assertVisible('select#ddl4334');
  await ui.setAndSave(app, 'select#ddl4334', 'Item Opening', 'No', 'FE_CR_002_refresh');
  await ui.openControlRoom(app);
  await ui.search(app, 'Item Opening');
  expect(await ui.shown(app.page, 'select#ddl4334'), 'Item Opening after the reload').toBe('No');
  await ui.search(app, '');
  expect(await ui.shown(app.page, 'select#ddl4193'), 'Show Internet Speed did not change').toBe('Yes');
  expect(await ui.shown(app.page, 'select#ddl5097'), 'Round off Required in Sale? did not change').toBe('Auto');
  expect(await app.page.locator('div.controlbox select:visible').count(), 'clearing the search shows all rows again').toBe(all);
  // Restore
  await ui.search(app, 'Item Opening');
  await ui.setAndSave(app, 'select#ddl4334', 'Item Opening', 'Yes');
});
