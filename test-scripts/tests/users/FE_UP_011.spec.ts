// FE_UP_011: A second role with the same name is accepted   (P3, Edge; Conflict - product decision)
// Expected (sheet): needs product decision. Code and live agree: both are saved, two roles share one name and cannot be
//           told apart in role pickers. This spec checks that observed behaviour (both saved, both offered).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_011). Module: users (User Power)
// Company QA GST Billing General; both QA_UP_DUP_<run> roles are deleted at the end. Invite User is only read (nobody invited).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Same role name twice → Roles > Create QA_UP_DUP_<run> > Save → Create the same name > Save → two rows with that name → Invite User > Role offers it twice',
  { tag: ['@FE_UP_011', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_011', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('DUP');
  try {
    await up.createRole(app, role, 'QA FE_UP_011 first', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 2. the same name again (no uniqueness rule anywhere: expected to save)
    await up.openRoles(app);
    await up.newRole(app);
    await up.fillRole(app, role, 'QA FE_UP_011 second');
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.View, true);
    const said = await up.saveRole(app, { expectSaved: false });
    await app.sleep(3);
    await app.note(`second save of the same name: ${said || '(no toast)'} ${await up.messages(app)}`);

    // 3. grid and Invite User > Role
    await up.home(app);
    await up.openRoles(app);
    const n = await up.roleCount(app, role);
    await app.screenshot('FE_UP_011');
    const offered = (await up.inviteRoleOptions(app)).filter((o) => o === role).length;
    await app.note(`rows named ${role}: ${n}; offered by Invite User: ${offered}`);
    expect(n, 'both roles are saved (two rows share one name)').toBe(2);
    expect(offered, 'both offered in the Role picker (cannot be told apart)').toBe(2);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
