// FE_UP_005: Delete a QA role not used by any user   (P2, Functional)
// Expected: question 'Do you want to delete selected role ?'; Yes gives a delete success message; the role leaves the list
//           and is not offered in the Role dropdown of Invite User.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_005). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_005_<run> made by the test (no user has it). Invite User is opened only to
// read its Role list and closed (nobody is invited). Steps: lib/userPowerSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Delete an unused QA role → Roles > QA_UP_005_<run> > Delete → Do you want to delete selected role ? → Yes → Delete Successfully → not in the role list → not offered by Invite User > Role',
  { tag: ['@FE_UP_005', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_005', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('005');
  try {
    await up.createRole(app, role, 'QA FE_UP_005', [['Dashboard', 'Net Sale', up.COL.View]]);
    expect(await up.inviteRoleOptions(app), 'precondition: the new role is offered by Invite User').toContain(role);

    // 1-2. Delete > the question > Yes (deleteRole waits for the question)
    await up.openRoles(app);
    const said = await up.deleteRole(app, role);
    await app.note(`after Yes: ${said}`);
    await app.waitText(up.MSG.deleted);

    // 3. Refresh the list
    await up.openRoles(app);
    expect(await up.roleCount(app, role), 'role left the list').toBe(0);
    expect(await up.inviteRoleOptions(app), 'not offered in Invite User > Role').not.toContain(role);
    await app.screenshot('FE_UP_005');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
