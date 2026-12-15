// FE_UP_059: Saved menu right applies to the restricted user: removed View hides the menu, re-ticked shows it   (P1, Permission; BLOCKED)
// Expected: Challan hidden after the first re-login, shown after the second; no other Sale entry changes.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Saved menu right applies after re-login → QA test user with QA_UP_059_<run> (Sale > Challan View) → admin unticks all Challan flags > Update → user signs in: no Challan → admin ticks View > Update → user signs in again: Challan shown, other Sale entries same',
  { tag: ['@FE_UP_059', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_059_<run>)');
  app.meta({ id: 'FE_UP_059', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('059');
  try {
    await up.createRole(app, role, 'QA FE_UP_059', [['Sale', 'Challan', up.COL.View], ['Sale', 'Bill', up.COL.View]]);
    await up.changeRole(app, role, (['IsAll', 'IsAdd', 'IsEdit', 'IsView', 'IsDelete', 'IsPrint', 'IsExport', 'IsCancel'] as up.Flag[]).map((f) => ['Sale', 'Challan', f, false] as [string, string, up.Flag, boolean]));
    // TODO live (second user): user signs in: Sale menu has no Challan (Bill still there).
    await up.changeRole(app, role, [['Sale', 'Challan', up.COL.View, true]]);
    // TODO live (second user): user signs in again: Challan shown; no other Sale entry changed.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
