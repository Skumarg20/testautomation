// FE_CR_001: Change one dropdown, Esc > Save > refresh OK: the new value is saved and read back after reload   (P2, Functional)
// Expected: 'Save Changes ?' alert, then 'Changes in control room setting, page need to refresh.' with OK; after the
//   reload select#ddl5097 shows Upper. After restore it shows Auto.   Review: Proper.
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test('Save one Control Room setting → QA Computer Hardware → Settings > Control Room > Configure → Round off Required in Sale? Auto → Upper → Esc → Save Changes ? → Save → page need to refresh → OK → reload shows Upper → restore Auto', { tag: ['@FE_CR_001', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_001', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.ensureSetting('Round off Required in Sale? = Auto');
  await ui.openControlRoom(app);
  expect(await ui.shown(app.page, 'select#ddl5097')).toBe('Auto');
  await ui.setAndSave(app, 'select#ddl5097', 'Round off Required in Sale?', 'Upper', 'FE_CR_001_refresh');
  await ui.openControlRoom(app);
  expect(await ui.shown(app.page, 'select#ddl5097'), 'after the reload').toBe('Upper');
  // Restore through the same screen
  await ui.setAndSave(app, 'select#ddl5097', 'Round off Required in Sale?', 'Auto');
  await ui.openControlRoom(app);
  expect(await ui.shown(app.page, 'select#ddl5097'), 'after the restore').toBe('Auto');
});
