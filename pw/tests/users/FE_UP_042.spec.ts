// FE_UP_042: Two admins change different flags of the SAME menu row: the later save overwrites the earlier one   (P2; Conflict)
// Expected: both Print and Cancel on. Code predicts Print lost (B's stale row copy with Print = 0 rewrites all 8 flags) -
// suspected bug (last write wins per menu row); a failure here is that finding.
// Two sessions = two tabs of the same QA super admin login (up.secondSession). TODO live: if MargBooks refuses the second
// tab (one tab per login), this case is Blocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_042_<run> (Sale > Bill View) made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Two admins, same row → role QA_UP_042_<run> → A and B open Edit → A: Sale > Bill Print > Update → B: Sale > Bill Cancel > Update → reopen in a fresh tab → Print and Cancel both on',
  { tag: ['@FE_UP_042', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_042', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('042');
  let b: Awaited<ReturnType<typeof up.secondSession>> | null = null;
  try {
    await up.createRole(app, role, 'QA FE_UP_042', [['Sale', 'Bill', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    b = await up.secondSession(app, up.COMPANY);
    await up.openRoles(b);
    await up.editRole(b, role);
    await app.page.bringToFront();
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Bill', up.COL.Print, true);
    await up.saveRole(app);
    await b.page.bringToFront();
    await up.showMenu(b, 'Sale');
    await up.setFlag(b, 'Bill', up.COL.Cancel, true);
    await up.saveRole(b);
    await up.closeSession(b);
    b = null;
    await app.page.bringToFront();
    await app.reload();
    const after = await up.readRole(app, role);
    const bill = after ? up.menuRow(after, 'Bill', 'Sale') : undefined;
    await app.note(`Sale > Bill after both saves: ${JSON.stringify(bill?.flags)}`);
    expect(bill, 'Sale > Bill in RoleMenuData').toBeTruthy();
    expect(bill!.flags.IsCancel, 'Cancel on (B)').toBe(1);
    expect(bill!.flags.IsPrint, 'Print on (A) - code predicts it is lost').toBe(1);
  } finally {
    if (b) await up.closeSession(b);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
