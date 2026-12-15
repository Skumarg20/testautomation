// FE_UP_049: Common Rights saved by Esc are not undone by the role Update, and Update does not need them   (P1, Functional)
// Expected: run 1: both kept. Run 2: the Common Right is saved (it was saved on Esc) and the menu tick is not.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_049_<run> made by the test and deleted at the end. Run 2 changes the same Common Right back to No and ticks
// Sale > Challan Print, then closes the role window without Update (the tick is not saved: 'Save Changes' answered no).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const RIGHT = 'Bill Party Name change allowed';

test('Common Rights save on Esc, Update saves the menu → role QA_UP_049_<run> → Common Rights Bill Party Name change allowed Yes > Esc > Save → Sale > Return Print → Update → reopen: both kept → run 2: Common Right No > Esc > Save, Sale > Challan Print, close without Update → reopen: Common Right No saved, Challan Print not',
  { tag: ['@FE_UP_049', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_049', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('049');
  try {
    await up.createRole(app, role, 'QA FE_UP_049', [['Dashboard', 'Net Sale', up.COL.View]]);
    // run 1
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setRight(app, RIGHT, 'Yes');
    await up.closeCommonRights(app, 'Yes');
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Return', up.COL.Print, true);
    await up.saveRole(app);
    const r1 = await up.readRights(app, role, [RIGHT]);
    expect(r1.values[RIGHT], 'run 1: Common Right kept').toBe('Yes');
    expect(r1.snap ? up.menuRow(r1.snap, 'Return', 'Sale')?.flags.IsPrint : null, 'run 1: Sale > Return Print kept').toBe(1);

    // run 2
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setRight(app, RIGHT, 'No');
    await up.closeCommonRights(app, 'Yes');
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Challan', up.COL.Print, true);
    await up.closeRole(app, 'No');
    const r2 = await up.readRights(app, role, [RIGHT]);
    expect(r2.values[RIGHT], 'run 2: the Common Right is saved (on Esc)').toBe('No');
    expect(r2.snap ? up.menuRow(r2.snap, 'Challan', 'Sale')?.flags.IsPrint : null, 'run 2: the menu tick is not saved').toBe(0);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
