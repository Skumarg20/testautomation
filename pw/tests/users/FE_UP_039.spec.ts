// FE_UP_039: Leaving the Change Power page by menu or browser Back without Save keeps the user's powers   (P2, Functional; BLOCKED)
// Expected: No new role is created, the user's role is unchanged and the ticks are not there.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Leave Change Power without Save → User tab > QA test user > Change Power (/mstr/user-config/<name>_<id>) → tick 2 boxes → browser Back (run 2: another menu) → no new role, user's role unchanged, ticks gone",
  { tag: ['@FE_UP_039', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a QA test user row whose Change Power may be opened)');
  app.meta({ id: 'FE_UP_039', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('039');
  try {
    await up.createRole(app, role, 'QA FE_UP_039', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    const total = await up.roleTotal(app);
    // TODO live (second user): the QA test user holds QA_UP_039_<run>; User tab > that user > Change Power; tick 2 boxes;
    // app.page.goBack(); (run 2: open another menu instead); open Change Power again: ticks not there.
    await up.openRoles(app);
    expect(await up.roleTotal(app), 'no new role created').toBe(total);
    // TODO live (second user): the user's Role in the User grid is still QA_UP_039_<run>.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
