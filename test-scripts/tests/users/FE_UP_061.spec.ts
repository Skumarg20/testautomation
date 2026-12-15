// FE_UP_061: Saved powers are the same from another session, after reload and after re-login   (P1, Functional; Conflict)
// Expected: all three views show the same saved values (the role is read fresh from RoleMenuData each time).
// Conflict (sheet, RL-13): server caches are per pod; a stale read in session B is recorded (and fails the check).
// Session B = a second tab of the same QA login (up.secondSession). TODO live: if MargBooks refuses the second tab, the
// session-B check is Blocked (the reload and re-login checks still apply).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_061_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const RIGHT = 'Bill Party Name change allowed';

test('Saved powers read the same everywhere → role QA_UP_061_<run> → A: Master > Rack Master Create > Update; Common Rights Bill Party Name change allowed Yes > Esc > Save → A: F5, reopen → B (other session): open the role → A: sign out/in, reopen → all the same',
  { tag: ['@FE_UP_061', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_061', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('061');
  let b: Awaited<ReturnType<typeof up.secondSession>> | null = null;
  try {
    await up.createRole(app, role, 'QA FE_UP_061', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 1. one menu tick > Update; one Common Right > Esc > Save
    await up.changeRole(app, role, [['Master', 'Rack Master', up.COL.Create, true]]);
    await up.setRights(app, role, [[RIGHT, 'Yes']]);
    const saved = await up.readRights(app, role, [RIGHT]);
    expect(saved.values[RIGHT]).toBe('Yes');
    expect(saved.snap ? up.menuRow(saved.snap, 'Rack Master')?.flags.IsAdd : null).toBe(1);

    // 2. A: F5, reopen
    await app.reload();
    const afterF5 = await up.readRights(app, role, [RIGHT]);
    // 3. B: other session
    b = await up.secondSession(app, up.COMPANY);
    const inB = await up.readRights(b, role, [RIGHT]);
    await up.closeSession(b);
    b = null;
    await app.page.bringToFront();
    // 4. A: sign out/in, reopen
    await app.relogin({ note: 'Sign out and in' });
    const afterLogin = await up.readRights(app, role, [RIGHT]);

    for (const [when, v] of [['after F5', afterF5], ['session B', inB], ['after re-login', afterLogin]] as const) {
      expect(v.values[RIGHT], `${when}: Common Right as saved`).toBe('Yes');
      expect(v.snap && saved.snap ? up.diffRoleData(saved.snap, v.snap) : ['(no snapshot)'], `${when}: same RoleMenuData`).toEqual([]);
    }
  } finally {
    if (b) await up.closeSession(b);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
