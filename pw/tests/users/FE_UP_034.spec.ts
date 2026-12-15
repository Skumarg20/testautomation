// FE_UP_034: Rename-only or description-only Update leaves every right as it was   (P2, Functional)
// Expected: name/description changed; all menu rights and Common Rights unchanged (RoleMenuData snapshot).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_034_<run> (some rights) made by the test; run 1 changes only the description,
// run 2 only the name to QA_UP_R_034_<run>; both names are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Description-only and name-only Update keep the rights → role QA_UP_034_<run> → Edit → description QA renamed <run> → Update → reopen: rights and Common Rights as before → Edit → name QA_UP_R_034_<run> → Update → reopen: rights and Common Rights as before',
  { tag: ['@FE_UP_034', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_034', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('034');
  const renamed = up.roleName('R_034');
  const desc = `QA renamed ${role.slice(-8)}`;
  try {
    await up.createRole(app, role, 'QA FE_UP_034', [['Sale', 'Bill', up.COL.View], ['Master', 'Rack Master', up.COL.Create]]);

    // run 1: description only
    const s0 = await up.editRole(app, role);
    await up.fillRole(app, null, desc);
    await up.saveRole(app);
    await up.openRoles(app);
    const s1 = await up.editRole(app, role);
    expect((await up.readNameDesc(app)).desc, 'description changed').toBe(desc);
    await up.closeRole(app, 'No');
    expect(s0 && s1, 'RoleMenuData read').toBeTruthy();
    expect(up.diffRoleData(s0!, s1!), 'description-only Update: rights and Common Rights unchanged').toEqual([]);

    // run 2: name only
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.fillRole(app, renamed);
    await up.saveRole(app);
    await up.openRoles(app);
    expect(await up.roleCount(app, renamed), 'listed under the new name').toBe(1);
    const s2 = await up.editRole(app, renamed);
    expect((await up.readNameDesc(app)).name, 'name changed').toBe(renamed);
    await up.closeRole(app, 'No');
    expect(up.diffRoleData(s0!, s2!), 'name-only Update: rights and Common Rights unchanged').toEqual([]);
    await app.screenshot('FE_UP_034');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role, renamed]); });
  }
});
