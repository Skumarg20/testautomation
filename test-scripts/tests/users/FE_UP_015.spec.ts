// FE_UP_015: A role and its powers are shared by every company of the login   (P1, Integration)
// Expected: company 2 shows the same role with Rack Master Create and the same Common Rights value: roles and User Power are
//           per login (tenant), not per company.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_015). Module: users (User Power)
// Companies: 1 = QA Billing General, 2 = QA GST Billing General (both QA test companies of the login).
// Role QA_UP_015_<run> made by the test and deleted at the end. Common Right label 'Bill Party Name change allowed'
// (TODO live: the exact label / option text 'Yes' in the Common Rights window).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const RIGHT = 'Bill Party Name change allowed';

test('Role is per login, not per company → QA Billing General: Roles > Create QA_UP_015_<run>, Master > Rack Master Create, Save → Edit > Common Rights > Bill Party Name change allowed = Yes > Esc > Save > Update → QA GST Billing General → same role: Rack Master Create, Bill Party Name change allowed Yes',
  { tag: ['@FE_UP_015', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_015', createsData: true });
  await app.useCompany(up.COMPANY_2);
  const role = up.roleName('015');
  try {
    // 1-2. company 1
    await up.createRole(app, role, 'QA FE_UP_015', [['Master', 'Rack Master', up.COL.Create]]);
    await up.setRights(app, role, [[RIGHT, 'Yes']], { update: true });

    // 3-4. company 2
    await up.home(app);
    await app.useCompany(up.COMPANY);
    await up.openRoles(app);
    expect(await up.roleCount(app, role), 'the role is listed in company 2').toBe(1);
    await up.editRole(app, role);
    expect((await up.flagsOf(app, 'Master', 'Rack Master')).IsAdd, 'Rack Master Create in company 2').toBe(true);
    await up.openCommonRights(app);
    expect(await up.readRight(app, RIGHT), `${RIGHT} in company 2`).toBe('Yes');
    await app.screenshot('FE_UP_015');
    await up.closeCommonRights(app, 'No');
    await up.closeRole(app, 'No');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
