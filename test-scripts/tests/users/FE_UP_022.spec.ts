// FE_UP_022: GSTR-3B menu right ticked/unticked is kept after Update   (P2, Functional)
// Expected: tick and untick are both kept after Update; the 'user sees GSTR-3B' part needs a second user.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_CACC_082, save part verified live 19-Nov-2026 in
// QA GST Mobile Trade, 58/58 steps: GSTR-3B is row 3 of Statutory Report; ticking it ticks the parent GST Report View).
// Blocked part (second test user) is left as a TODO block below; the save part runs. Module: users (User Power)
// Company QA GST Billing General; role QA_UP_022_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('GSTR-3B right kept after Update → Roles > Create QA_UP_022_<run> > Save → Edit > Statutory Report > GSTR-3B View > Update → Edit: GSTR-3B View and GST Report View ticked → untick > Update → Edit: GSTR-3B View unticked',
  { tag: ['@FE_UP_022', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_022', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('022');
  try {
    // 1. new role, saved (one harmless right so the role is not empty)
    await up.createRole(app, role, 'QA FE_UP_022', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 2. Edit > Statutory Report > tick View on GSTR-3B > Update
    await up.changeRole(app, role, [['Statutory Report', 'GSTR-3B', up.COL.View, true]]);
    // 3. Edit again: GSTR-3B View ticked; parent GST Report View ticked
    await up.editRole(app, role);
    expect((await up.flagsOf(app, 'Statutory Report', 'GSTR-3B')).IsView, 'GSTR-3B View kept').toBe(true);
    expect((await up.rowFlags(app, 'GST Report')).IsView, 'parent GST Report View ticked').toBe(true);
    await app.screenshot('FE_UP_022_ticked');
    // 4. untick > Update > Edit again
    await up.setFlag(app, 'GSTR-3B', up.COL.View, false);
    await up.saveRole(app);
    await up.openRoles(app);
    await up.editRole(app, role);
    expect((await up.flagsOf(app, 'Statutory Report', 'GSTR-3B')).IsView, 'GSTR-3B View removal kept').toBe(false);
    await app.screenshot('FE_UP_022');
    await up.closeRole(app, 'No');
    // TODO live (second user): a QA test user holding this role signs in and sees Statutory Report > GSTR-3B only while
    // it is ticked (Blocked: second test user needed).
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
