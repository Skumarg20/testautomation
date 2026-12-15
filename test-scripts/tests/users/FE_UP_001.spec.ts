// FE_UP_001: Create a role with name, description and one right; reopen shows exactly what was saved   (P2, Functional)
// Expected: toast 'Role saved Successfully', dialog closes, role listed with its description; on reopen Net Sale is Full
//           and every other menu has the new-role state (all 0).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_001 + TC_USER_002). Module: users (User Power)
// Company QA GST Billing General. Roles are per login (not per company): only the role this test makes,
// QA_UP_001_<run>, is touched, and it is deleted at the end. Steps: lib/userPowerSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Create a role and reopen it → Roles > Create → QA_UP_001_<run>, description, Dashboard > Net Sale Full → F10 Save → Role Saved Successfully, listed with description → Edit → name, description, Net Sale Full, every other menu all 0',
  { tag: ['@FE_UP_001', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_001', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('001');
  const desc = 'QA user power test';
  try {
    // 1-4. Roles > New; name + description; Dashboard > Net Sale Full; Save
    await up.openRoles(app);
    await up.newRole(app);
    await up.fillRole(app, role, desc);
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.Full, true);
    await up.saveRole(app);                                   // waits for 'Role Saved Successfully'
    expect(await app.page.locator('ngb-modal-window:visible', { hasText: 'Role Configurations' }).count(), 'the dialog closes').toBe(0);
    await up.openRoles(app);
    expect(await up.roleCount(app, role), 'role listed once').toBe(1);
    await app.assertVisible(`xpath=${up.roleRowX(role)}//div[normalize-space()=${up.xq(desc)}]`, { note: 'listed with its description' });

    // 5-6. Edit: name, description, Net Sale, the rest untouched (all 0)
    const snap = await up.editRole(app, role);
    expect(await up.readNameDesc(app)).toEqual({ name: role, desc });
    expect((await up.flagsOf(app, 'Dashboard', 'Net Sale')).IsAll, 'Net Sale Full').toBe(true);
    expect(snap, 'RoleMenuData read on reopen').toBeTruthy();
    const net = up.menuRow(snap!, 'Net Sale');
    expect(net, 'Net Sale row in RoleMenuData').toBeTruthy();
    // the parent row of Net Sale (Dashboard) may carry the tick with it (grid rule): it is not 'another menu'
    const others = up.ticked(snap!).filter((k) => k !== `${net!.text}#${net!.id}` && !k.endsWith(`#${net!.parent}`));
    await app.note(`ticked rows besides Net Sale: ${others.join(', ') || '(none)'}`);
    expect(others, 'every other menu has the new-role state (all 0)').toEqual([]);
    await app.screenshot('FE_UP_001');
    await up.closeRole(app, 'No');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
