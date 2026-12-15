// FE_UP_056: Change Power saved with no change says 'Permission not changed' and creates nothing   (P2, Functional; BLOCKED)
// Expected: Toast 'Permission not changed'; no role created; user's role unchanged.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Change Power with no net change → User tab > QA test user > Change Power → tick and untick a box → Save → 'Permission not changed', no role created, user's role unchanged",
  { tag: ['@FE_UP_056', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a QA test user whose Change Power may be used)');
  app.meta({ id: 'FE_UP_056', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('056');
  try {
    await up.createRole(app, role, 'QA FE_UP_056', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    const total = await up.roleTotal(app);
    // TODO live (second user): the QA test user holds QA_UP_056_<run>; User tab > that user > Change Power; tick and untick
    // one box; Save; app.waitText(up.MSG.notChanged).
    await up.openRoles(app);
    expect(await up.roleTotal(app), 'no role created').toBe(total);
    // TODO live (second user): the user's role in the User grid is still QA_UP_056_<run>.
  } finally {
    await app.cleanup(async () => { await up.removeRolesLike(app, 'QA_UP_056'); });
  }
});
