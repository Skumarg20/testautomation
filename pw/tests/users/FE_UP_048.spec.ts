// FE_UP_048: Two admins save different Common Rights of the same role: the later save wipes the earlier one   (P1; Conflict)
// Expected: both values Yes. Code predicts A's change is lost (B posts the whole string loaded before A saved) -
// suspected bug; a failure here is that finding.
// Two sessions = two tabs of the same QA super admin login (up.secondSession). TODO live: if MargBooks refuses the second
// tab (one tab per login), this case is Blocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_048_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const A_RIGHT = 'Bill Party Name change allowed';
const B_RIGHT = 'Pass Voucher on entry';

test('Two admins, different Common Rights → role QA_UP_048_<run> → A and B open Edit → A: Bill Party Name change allowed Yes > Esc > Save → B: Pass Voucher on entry Yes > Esc > Save → fresh tab: both Yes',
  { tag: ['@FE_UP_048', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_048', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('048');
  let b: Awaited<ReturnType<typeof up.secondSession>> | null = null;
  try {
    await up.createRole(app, role, 'QA FE_UP_048', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    b = await up.secondSession(app, up.COMPANY);
    await up.openRoles(b);
    await up.editRole(b, role);
    await app.page.bringToFront();
    await up.openCommonRights(app);
    await up.setRight(app, A_RIGHT, 'Yes');
    await up.closeCommonRights(app, 'Yes');
    await b.page.bringToFront();
    await up.openCommonRights(b);
    await up.setRight(b, B_RIGHT, 'Yes');
    await up.closeCommonRights(b, 'Yes');
    await up.closeSession(b);
    b = null;
    await app.page.bringToFront();
    await up.closeRole(app, 'No');
    await app.reload();
    const { values } = await up.readRights(app, role, [A_RIGHT, B_RIGHT]);
    expect(values[B_RIGHT], 'B: Pass Voucher on entry Yes').toBe('Yes');
    expect(values[A_RIGHT], "A: Bill Party Name change allowed Yes (code predicts A's change is lost)").toBe('Yes');
  } finally {
    if (b) await up.closeSession(b);
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
