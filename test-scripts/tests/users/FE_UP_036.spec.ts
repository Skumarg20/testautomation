// FE_UP_036: Ticking a parent row ticks all its children and every child is saved   (P2, Functional)
// Expected: all children have View after reopen; rows under other parents unchanged.
// Data: parent row with 3+ children = Statutory Report > GST Report (children GSTR-1, GSTR-3B, ...; TODO live: confirm it
// has 3+ children in this company - the spec checks it from RoleMenuData).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_036_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Parent tick ticks and saves every child → role QA_UP_036_<run> → Edit → Statutory Report > GST Report View → Update → reopen → every child of GST Report has View, rows under other parents unchanged',
  { tag: ['@FE_UP_036', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_036', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('036');
  try {
    await up.createRole(app, role, 'QA FE_UP_036', [['Dashboard', 'Net Sale', up.COL.View]]);
    const before = await up.editRole(app, role);
    await up.showMenu(app, 'Statutory Report');
    await up.setFlag(app, 'GST Report', up.COL.View, true);
    await up.saveRole(app);

    await up.openRoles(app);
    const after = await up.readRole(app, role);
    expect(before && after, 'RoleMenuData read before and after').toBeTruthy();
    const parent = up.menuRow(after!, 'GST Report')!;
    const kids = up.childRows(after!, parent.id);
    await app.note(`children of GST Report: ${kids.map((k) => `${k.text}=${k.flags.IsView}`).join(', ')}`);
    expect(kids.length, 'a parent with 3+ children').toBeGreaterThanOrEqual(3);
    for (const k of kids) expect(k.flags.IsView, `child ${k.text} has View`).toBe(1);
    const allowed = new Set([`${parent.text}#${parent.id}`, ...kids.map((k) => `${k.text}#${k.id}`)]);
    const others = up.touched(up.diffRoleData(before!, after!)).menus.filter((k) => !allowed.has(k) && !k.endsWith(`#${parent.parent}`));
    expect(others, 'rows under other parents unchanged').toEqual([]);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
