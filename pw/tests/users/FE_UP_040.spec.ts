// FE_UP_040: Role Update fails (API error / network drop): no rights are half-saved and the admin is told   (P1, Negative; BLOCKED)
// Expected: clear error message; none of the 3 changes saved (all or nothing); Update can be retried. (Conflict RL-12: no error message found in code and isApiCalled is never reset after a failure.)
// Blocked (sheet "Verified in App"): needs network/API fault injection. The failure is written with Playwright's page.route (POST UserConfiguration/RoleSave aborted), so the skip can be lifted once the lead accepts route-based fault injection - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Failed role Update saves nothing → role QA_UP_040_<run> → Edit → change Sale, Purchase and Master rows → RoleSave made to fail → Update → error message → Update again → network back → reopen: equals the snapshot',
  { tag: ['@FE_UP_040', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: needs network/API fault injection (written with page.route abort of RoleSave; lead to approve)');
  app.meta({ id: 'FE_UP_040', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('040');
  const fail = '**/UserConfiguration/RoleSave**';
  try {
    await up.createRole(app, role, 'QA FE_UP_040', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    const before = await up.editRole(app, role);
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Bill', up.COL.Print, true);
    await up.showMenu(app, 'Purchase');
    await up.setFlag(app, 'Order', up.COL.View, true);
    await up.showMenu(app, 'Master');
    await up.setFlag(app, 'Rack Master', up.COL.Create, true);
    // 2-3. RoleSave fails; Update; read the message
    await app.page.route(fail, (r) => r.abort('failed'));
    const said1 = await up.saveRole(app, { expectSaved: false });
    await app.sleep(3);
    const msg = `${said1} ${await up.messages(app)}`;
    await app.note(`Update with RoleSave failing: ${msg.slice(0, 200)}`);
    await app.screenshot('FE_UP_040_failed');
    // 4. Update again without reopening (RL-12: may do nothing)
    await up.watchSaves(app);
    await up.saveRole(app, { expectSaved: false });
    await app.sleep(3);
    await app.page.unroute(fail);
    await up.closeRole(app, 'No');
    // 5. reopen: nothing half-saved
    const after = await up.readRole(app, role);
    expect(/error|fail|not saved|try again|went wrong/i.test(msg), 'a clear error message').toBe(true);
    await app.assertRequests('UserConfiguration/RoleSave >= 1');  // the retry really sent a request
    expect(before && after ? up.diffRoleData(before, after) : ['(no snapshot)'], 'none of the 3 changes saved').toEqual([]);
  } finally {
    await app.page.unroute(fail).catch(() => undefined);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
