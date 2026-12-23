// FE_UP_026: Role with only Create on Rack Master can create but not edit or delete   (P2, Permission; BLOCKED)
// Expected: Create offered; Edit and Delete not offered or refused.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Create-only Rack Master right → role QA_UP_026_<run>: Master > Rack Master Create only → QA test user signs in → Rack Master: Create offered, Edit and Delete not offered or refused',
  { tag: ['@FE_UP_026', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_026_<run>)');
  app.meta({ id: 'FE_UP_026', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('026');
  try {
    await up.createRole(app, role, 'QA FE_UP_026', [['Master', 'Rack Master', up.COL.Create]]);
    // TODO live (second user): user signs in; Master > Rack Master; create QA_Rack_<run> (allowed); Edit and Delete on it
    // not offered or refused. Clean-up: delete QA_Rack_<run> as super admin.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
