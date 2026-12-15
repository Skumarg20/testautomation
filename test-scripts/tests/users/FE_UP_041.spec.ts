// FE_UP_041: Two admins save different menus of the same role at the same time: both changes kept   (P1, Integration)
// Expected: both Sale > Bill Print and Rack Master Create are saved; nothing else changed.
// Two sessions = two tabs of the same QA super admin login (the sheet: 'two tabs ... same login is enough'): session B is a
// second tab of the signed-in browser (up.secondSession). TODO live: if MargBooks refuses the second tab (one tab per
// login), this case is Blocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_041_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Two admins, different menus → role QA_UP_041_<run> → A and B open Edit (both loaded first) → A: Sale > Bill Print > Update → B: Master > Rack Master Create > Update → reopen in a fresh tab → both saved, nothing else changed',
  { tag: ['@FE_UP_041', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_041', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('041');
  let b: Awaited<ReturnType<typeof up.secondSession>> | null = null;
  try {
    await up.createRole(app, role, 'QA FE_UP_041', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 1. A and B open Edit before any save
    await up.openRoles(app);
    const before = await up.editRole(app, role);
    b = await up.secondSession(app, up.COMPANY);
    await up.openRoles(b);
    await up.editRole(b, role);
    // 2. A: Sale > Bill Print > Update
    await app.page.bringToFront();
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Bill', up.COL.Print, true);
    await up.saveRole(app);
    // 3. B: Master > Rack Master Create > Update
    await b.page.bringToFront();
    await up.showMenu(b, 'Master');
    await up.setFlag(b, 'Rack Master', up.COL.Create, true);
    await up.saveRole(b);
    await up.closeSession(b);
    b = null;
    // 4. fresh read
    await app.page.bringToFront();
    await app.reload();
    const after = await up.readRole(app, role);
    expect(before && after, 'RoleMenuData read').toBeTruthy();
    const bill = up.menuRow(after!, 'Bill', 'Sale')!;
    const rack = up.menuRow(after!, 'Rack Master')!;
    expect(bill.flags.IsPrint, 'Sale > Bill Print saved (A)').toBe(1);
    expect(rack.flags.IsAdd, 'Rack Master Create saved (B)').toBe(1);
    const diff = up.diffRoleData(before!, after!);
    await app.note(`changes: ${diff.join('; ')}`);
    const ok = new Set([`${bill.text}#${bill.id}`, `${rack.text}#${rack.id}`]);
    // View forced on with Print (grid rule) is part of A's change
    expect(diff.filter((d) => ![...ok].some((k) => d.startsWith(`menu ${k} `))), 'nothing else changed').toEqual([]);
  } finally {
    if (b) await up.closeSession(b);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
