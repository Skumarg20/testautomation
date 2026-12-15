// FE_UP_033: Tick a box and untick it again, then Update: no right changes   (P2, Edge; Conflict)
// Expected: all rights equal the snapshot (Rack Master Delete off). View may be forced on by the tick (grid rule) - if View
//           was off before and is now on, that is a side effect to report (this spec then fails with that diff).
// Owner e-mail 'User Role Change Notification' (step 5) cannot be read by the test: noted only.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_033_<run> made by the test (Rack Master unticked); deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Tick then untick changes nothing → role QA_UP_033_<run> → Edit → Master > Rack Master Delete on, then off → F10 Update → reopen → every right equals the snapshot (Delete off, View as before)',
  { tag: ['@FE_UP_033', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_033', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('033');
  try {
    await up.createRole(app, role, 'QA FE_UP_033', [['Dashboard', 'Net Sale', up.COL.View]]);
    const before = await up.editRole(app, role);
    await up.showMenu(app, 'Master');
    await up.clickFlag(app, 'Rack Master', up.COL.Delete);
    await up.clickFlag(app, 'Rack Master', up.COL.Delete);
    await app.note(`Rack Master on screen before Update: ${JSON.stringify(await up.rowFlags(app, 'Rack Master'))}`);
    await up.saveRole(app);

    await up.openRoles(app);
    const after = await up.readRole(app, role);
    expect(before && after, 'RoleMenuData read before and after').toBeTruthy();
    const diff = up.diffRoleData(before!, after!);
    await app.note(`changes: ${diff.join('; ') || '(none)'}; owner e-mail: not readable by the test (note it by hand)`);
    const rm = up.menuRow(after!, 'Rack Master');
    expect(rm?.flags.IsDelete ?? 0, 'Rack Master Delete off').toBe(0);
    expect(diff, 'all rights equal the snapshot (a View 0->1 here is the side effect to report)').toEqual([]);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
