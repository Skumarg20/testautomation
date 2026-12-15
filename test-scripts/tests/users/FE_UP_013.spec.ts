// FE_UP_013: Changing a user's role gives that user the new role's powers after re-login   (P1, Permission; BLOCKED)
// Expected: After re-login the user's menu follows QA_UP_B_<run> (Sale Bill hidden). Before re-login the old menu stays.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("User's new role applies after re-login → QA test user with QA_UP_A_<run> → User tab > Edit > Role = QA_UP_B_<run> (no Sale Bill View) > Update → before re-login: old menu → after re-login: Sale > Bill hidden",
  { tag: ['@FE_UP_013', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a QA test user who can sign in with role QA_UP_A/B_<run>)');
  app.meta({ id: 'FE_UP_013', createsData: true });
  await app.useCompany(up.COMPANY);
  const a = up.roleName('A_013');
  const b = up.roleName('B_013');
  try {
    await up.createRole(app, a, 'QA FE_UP_013 A', [['Sale', 'Bill', up.COL.View]]);
    await up.createRole(app, b, 'QA FE_UP_013 B', [['Dashboard', 'Net Sale', up.COL.View]]);
    // TODO live (second user): User tab > the QA test user > Edit > Role (select#operatortype) = QA_UP_B_<run> > Update.
    // TODO live (second user): before re-login the user still sees Sale > Bill; the user signs in again; Sale > Bill hidden.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    // TODO live (second user): set the user's role back to QA_UP_A_<run> first, else the delete is refused.
    await app.cleanup(async () => { await up.removeRoles(app, [a, b]); });
  }
});
