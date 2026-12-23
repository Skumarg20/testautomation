// FE_UP_038: Close or Esc out of Role Configurations without Update keeps the old rights   (P1, Functional)
// Expected: no RoleSave request is sent; all rights equal the snapshot.
// Run 1: Esc and 'don't save' at 'Save Changes'; run 2: the Close button (and 'don't save' if asked).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_038_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

async function tickThree(app: App): Promise<void> {
  await up.showMenu(app, 'Sale');
  await up.setFlag(app, 'Bill', up.COL.Print, true);
  await up.setFlag(app, 'Challan', up.COL.View, true);
  await up.showMenu(app, 'Master');
  await up.setFlag(app, 'Rack Master', up.COL.Create, true);
}

test('Leaving without Update keeps the rights → role QA_UP_038_<run> → Edit → tick 3 boxes in Sale and Master → Esc → Save Changes: no → reopen: as before, no RoleSave → again with Close → reopen: as before, no RoleSave',
  { tag: ['@FE_UP_038', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_038', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('038');
  try {
    await up.createRole(app, role, 'QA FE_UP_038', [['Dashboard', 'Net Sale', up.COL.View]]);
    for (const how of ['esc', 'button'] as const) {
      await up.openRoles(app);
      const before = await up.editRole(app, role);
      await tickThree(app);
      await up.watchSaves(app);
      const asked = await up.closeRole(app, 'No', how);
      await app.note(`${how}: 'Save Changes' asked = ${asked}`);
      await app.assertRequests('UserConfiguration/RoleSave == 0');
      const after = await up.readRole(app, role);
      expect(before && after, 'RoleMenuData read').toBeTruthy();
      expect(up.diffRoleData(before!, after!), `${how}: all rights equal the snapshot`).toEqual([]);
    }
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
