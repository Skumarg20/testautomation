// FE_UP_066: Common Rights change of a role used by many users reaches every user after their re-login   (P3, Integration; BLOCKED)
// Expected: All users of the role follow the new value after re-login; users still signed in keep the old value until re-login.
// Blocked (sheet "Verified in App"): second test user needed (3+ QA test users holding the role) - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Common Right reaches every user after re-login → QA_UP_066_<run> held by 3+ QA test users → Pass Voucher on entry changed > Esc > Save → each user signs in again and enters a voucher → new value; signed-in users keep the old one until re-login',
  { tag: ['@FE_UP_066', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (3+ QA test users holding QA_UP_066_<run>)');
  app.meta({ id: 'FE_UP_066', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('066');
  try {
    await up.createRole(app, role, 'QA FE_UP_066', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.setRights(app, role, [['Pass Voucher on entry', 'Yes']]);
    // TODO live (second user): each QA test user (signed in before the change) enters a voucher: old behaviour; signs in
    // again and enters a voucher: new behaviour. Restore: Pass Voucher on entry back.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
