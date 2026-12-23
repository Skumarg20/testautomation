// FE_UP_004: Edit a role: change description and one menu right, Update - only that menu changes   (P1, Functional)
// Expected: 'Role saved Successfully'; new description and Ledger Master Full shown; every other row of every side menu
//           equals the snapshot (GET UserConfiguration/RoleMenuData read when the role was opened).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_004). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_004_<run> made by the test with known rights on Sale, Purchase and Master
// (Sale > Bill View, Purchase > Order View, Master > Rack Master Create); deleted at the end. Steps: lib/userPowerSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Edit description and one right → role QA_UP_004_<run> (Sale, Purchase, Master rights) → Edit → description QA edit <run> → Master > Ledger Master Full → F10 Update → Role Saved Successfully → reopen → description and Ledger Master Full, every other row as before',
  { tag: ['@FE_UP_004', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_004', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('004');
  const desc = `QA edit ${role.slice(-8)}`;
  try {
    await up.createRole(app, role, 'QA FE_UP_004', [['Sale', 'Bill', up.COL.View], ['Purchase', 'Order', up.COL.View], ['Master', 'Rack Master', up.COL.Create]]);

    const before = await up.editRole(app, role);          // the 'before' snapshot (RoleMenuData)
    await up.fillRole(app, null, desc);
    await up.showMenu(app, 'Master');
    await up.setFlag(app, 'Ledger Master', up.COL.Full, true);
    await up.saveRole(app);                                // 'Role Saved Successfully'

    await up.openRoles(app);
    const after = await up.editRole(app, role);
    expect((await up.readNameDesc(app)).desc, 'new description').toBe(desc);
    expect((await up.flagsOf(app, 'Master', 'Ledger Master')).IsAll, 'Ledger Master Full').toBe(true);
    expect(before && after, 'RoleMenuData read before and after').toBeTruthy();
    const lm = up.menuRow(before!, 'Ledger Master')!;
    const diff = up.diffRoleData(before!, after!);
    await app.note(`changes: ${diff.join('; ')}`);
    const t = up.touched(diff);
    expect(t.menus.filter((k) => k !== `${lm.text}#${lm.id}`), 'every other row of every side menu equals the snapshot').toEqual([]);
    expect(t.rights, 'Common Rights unchanged').toEqual([]);
    await app.screenshot('FE_UP_004');
    await up.closeRole(app, 'No');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
