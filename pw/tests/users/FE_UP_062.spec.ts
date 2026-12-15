// FE_UP_062: Delete a role that a user still holds   (P1, Negative; BLOCKED)
// Expected: Refused both times: 'Selected role can't be deletable, it's used by N user's'. (Conflict RL-07: when the User grid was not loaded first, the delete may be allowed.)
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("A role in use cannot be deleted → QA test user holds QA_UP_062_<run> → /mstr/usermaster straight to Roles > Delete > Yes → refused → User tab first, then Roles > Delete → refused",
  { tag: ['@FE_UP_062', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user holding role QA_UP_062_<run>)');
  app.meta({ id: 'FE_UP_062', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('062');
  try {
    await up.createRole(app, role, 'QA FE_UP_062', [['Dashboard', 'Net Sale', up.COL.View]]);
    // TODO live (second user): assign QA_UP_062_<run> to the QA test user.
    for (const run of ['roles first', 'user tab first']) {
      if (run === 'roles first') {
        await app.goto('/mstr/usermaster');
        await app.clickText('Roles', { exact: true });     // straight to Roles, the User grid not looked at
        await app.sleep(3);
      } else await up.openRoles(app);
      await up.clickRowButton(app, role, 'delete');
      if (await app.page.getByText(up.MSG.askDelete).first().isVisible().catch(() => false)) {
        await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes (the case asks for it)' });
      }
      await app.waitText(up.MSG.inUse);
      await up.openRoles(app);
      expect(await up.roleCount(app, role), `${run}: role still listed`).toBe(1);
    }
    // TODO live (second user): the user signs in and still gets the menu of the role.
  } finally {
    // TODO live (second user): give the user another QA role before this delete.
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
