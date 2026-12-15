// FE_UP_031: Untouched side menus keep every flag after Update (only the opened menu changed)   (P1, Functional)
// Expected: only Sale > Challan Print changed (plus View if it was off, forced by the grid rule). Every other row of every
//           side menu, including unticked flags, equals the snapshot (RoleMenuData before vs after).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_031_<run> made by the test with a mixed set of ticks on Sale (Bill Create +
// View), Purchase (Order View), Accounts Report (its first row View; TODO live: row names of that menu) and Master
// (Rack Master Create); deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Only the opened menu changes → role QA_UP_031_<run> with mixed ticks on Sale, Purchase, Accounts Report, Master → Edit → only Sale: Challan Print → F10 Update → reopen → only Sale > Challan Print (and View) differ from the snapshot',
  { tag: ['@FE_UP_031', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_031', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('031');
  try {
    await up.createRole(app, role, 'QA FE_UP_031', [
      ['Sale', 'Bill', up.COL.Create], ['Sale', 'Bill', up.COL.View], ['Purchase', 'Order', up.COL.View],
      ['Accounts Report', '#first', up.COL.View], ['Master', 'Rack Master', up.COL.Create]]);

    // 1-4. Edit; open only Sale; tick Print on Challan; Update
    const before = await up.editRole(app, role);
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Challan', up.COL.Print, true);
    await up.saveRole(app);

    // 5. Reopen, compare with the snapshot
    await up.openRoles(app);
    const after = await up.readRole(app, role);
    expect(before && after, 'RoleMenuData read before and after').toBeTruthy();
    const ch = up.menuRow(before!, 'Challan', 'Sale');
    expect(ch, 'Sale > Challan in RoleMenuData').toBeTruthy();
    const diff = up.diffRoleData(before!, after!);
    await app.note(`changes: ${diff.join('; ')}`);
    const key = `${ch!.text}#${ch!.id}`;
    expect(diff.filter((d) => !(d.startsWith(`menu ${key} IsPrint`) || d.startsWith(`menu ${key} IsView 0->1`))),
      'every other row of every side menu equals the snapshot').toEqual([]);
    expect(after!.menus[key]?.flags.IsPrint, 'Sale > Challan Print saved').toBe(1);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
