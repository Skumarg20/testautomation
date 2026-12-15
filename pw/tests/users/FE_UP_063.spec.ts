// FE_UP_063: An Admin-role user removes the User Access right from their own role   (P2, Edge; BLOCKED)
// Expected: After re-login the test user no longer sees User Access & Privileges; the super admin can still open and restore the role (no lock-out).
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Admin user removes own User Access right → QA test user (QA_UP_ADM_<run> with User Access & Privileges) unticks it > Update → signs out/in: menu gone → super admin opens the role and ticks it back",
  { tag: ['@FE_UP_063', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a non-super-admin QA test user holding QA_UP_ADM_<run>)');
  app.meta({ id: 'FE_UP_063', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('ADM');
  try {
    // TODO live: side menu / row of 'User Access & Priveledges' in Role Configurations (menu linkid 162184169)
    await up.createRole(app, role, 'QA FE_UP_063', [['Settings', 'User Access & Priveledges', up.COL.Full]]);
    // TODO live (second user): the test user: Roles > QA_UP_ADM_<run> > untick User Access & Privileges > Update; sign out/in;
    // the menu is gone.
    await up.changeRole(app, role, [['Settings', 'User Access & Priveledges', up.COL.View, true]]);
    expect((await up.readRole(app, role)) ? true : false, 'super admin can still open and restore the role').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
