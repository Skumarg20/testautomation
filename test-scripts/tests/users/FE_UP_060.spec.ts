// FE_UP_060: Saved Common Right applies after re-login: Back Date Billing Allowed blocks a back-dated sale   (P1, Permission; BLOCKED)
// Expected: 'Back Date Billing Not Allowed'; the bill is not saved. Super admin is not blocked.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Back Date Billing Allowed blocks the user → Control Room Sale BackDate Billing = Yes → QA_UP_060_<run> > Common Rights > Back Date Billing Allowed = Receive (purchase only) > Esc > Save → QA test user: Sale > Bill dated yesterday > Save → 'Back Date Billing Not Allowed', not saved",
  { tag: ['@FE_UP_060', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_060_<run>)');
  app.meta({ id: 'FE_UP_060', createsData: true });
  await app.useCompany(up.COMPANY);
  // TODO live: the exact Control Room label of 'Sale BackDate Billing' (put back automatically after the test)
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const role = up.roleName('060');
  try {
    await up.createRole(app, role, 'QA FE_UP_060', [['Sale', 'Bill', up.COL.Full]]);
    await up.setRights(app, role, [['Back Date Billing Allowed', 'Receive']]);
    // TODO live (second user): user signs in; Sale > Bill dated yesterday > Save -> app.waitText('Back Date Billing Not Allowed');
    // the bill is not saved. Super admin: the same back-dated bill is not blocked (do not save it, or delete it after).
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
