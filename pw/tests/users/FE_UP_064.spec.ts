// FE_UP_064: Double-click Save on a new role creates one role only   (P2, Edge)
// Expected: one RoleSave request, one role.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_DBL_<run> made by the test; every copy is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Double Save makes one role → Roles > Create → QA_UP_DBL_<run>, one right → double-click F10 Save → one RoleSave request, one role listed',
  { tag: ['@FE_UP_064', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_064', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('DBL');
  try {
    await up.openRoles(app);
    await up.newRole(app);
    await up.fillRole(app, role, 'QA FE_UP_064');
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.View, true);
    await up.watchSaves(app);
    await app.dblclick('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")][not(contains(normalize-space(),"Changes"))])[1]', { note: 'Double-click F10 Save' });
    await app.sleep(5);
    await app.assertRequests('UserConfiguration/RoleSave == 1');
    await up.home(app);
    await up.openRoles(app);
    expect(await up.roleCount(app, role), 'one role').toBe(1);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
