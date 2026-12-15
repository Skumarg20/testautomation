// FE_UP_051: Common Rights save fails: the admin gets no message and the popup is already closed   (P1, Negative; BLOCKED)
// Expected: a clear error and the popup stays open with the changes. After reopen neither change is saved (single UPDATE, nothing half-saved). (Conflict RL-10: the failure is silent in code.)
// Blocked (sheet "Verified in App"): needs network/API fault injection. Written with page.route (POST UserConfiguration/UpdateRoleCommonrightsData aborted); the skip can be lifted once the lead accepts route-based fault injection - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Failed Common Rights save → role QA_UP_051_<run> → Common Rights: change 2 values → UpdateRoleCommonrightsData made to fail → Esc > Save → clear error, popup stays open → network back → reopen: neither change saved',
  { tag: ['@FE_UP_051', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: needs network/API fault injection (written with page.route abort of UpdateRoleCommonrightsData; lead to approve)');
  app.meta({ id: 'FE_UP_051', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('051');
  const fail = '**/UserConfiguration/UpdateRoleCommonrightsData**';
  const A = 'Bill Party Name change allowed';
  const B = 'Pass Voucher on entry';
  try {
    await up.createRole(app, role, 'QA FE_UP_051', [['Dashboard', 'Net Sale', up.COL.View]]);
    const start = await up.readRights(app, role, [A, B]);
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setRight(app, A, await up.otherOption(app, A));
    await up.setRight(app, B, await up.otherOption(app, B));
    await app.page.route(fail, (r) => r.abort('failed'));
    await up.closeCommonRights(app, 'Yes');
    await app.sleep(3);
    const msg = await up.messages(app);
    const popupOpen = await app.page.locator('ngb-modal-window:visible', { hasText: 'Common Rights' }).count() > 0;
    await app.note(`after the failed save: popup open = ${popupOpen}; messages: ${msg.slice(0, 200)}`);
    await app.screenshot('FE_UP_051_failed');
    await app.page.unroute(fail);
    expect(/error|fail|not saved|try again|went wrong/i.test(msg), 'a clear error message (RL-10: silent)').toBe(true);
    expect(popupOpen, 'the popup stays open with the changes').toBe(true);
    await up.home(app);
    const end = await up.readRights(app, role, [A, B]);
    expect(end.values, 'neither change saved').toEqual(start.values);
  } finally {
    await app.page.unroute(fail).catch(() => undefined);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
