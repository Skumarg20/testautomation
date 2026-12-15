// FE_UP_025: Rights change reaches a logged-in user only after the user signs in again   (P1, Permission; BLOCKED)
// Expected: Menu still shows Rack Master until re-login; after re-login Rack Master is hidden. (Conflict: code also rewrites RoleRight in dashboard/getMenuData paths - record what a plain refresh does.)
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Rights reach a signed-in user only after re-login → QA test user (QA_UP_025_<run>: Rack Master View) signed in → admin removes Rack Master View > Update → user refreshes: Rack Master still shown → user signs out/in: Rack Master hidden',
  { tag: ['@FE_UP_025', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user signed in with role QA_UP_025_<run>)');
  app.meta({ id: 'FE_UP_025', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('025');
  try {
    await up.createRole(app, role, 'QA FE_UP_025', [['Master', 'Rack Master', up.COL.View]]);
    // TODO live (second user): the user is signed in with the role (other browser).
    await up.changeRole(app, role, [['Master', 'Rack Master', up.COL.View, false]]);
    // TODO live (second user): user refreshes and opens Master: Rack Master still listed (record it either way).
    // TODO live (second user): user signs out and in: Rack Master hidden.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
