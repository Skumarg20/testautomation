// FE_UP_045: Defaults do not overwrite saved Common Rights when the role is saved again   (P1, Functional)
// Expected: UP 19 stays 10 and UP 34 stays Yes after every save; Esc with no change shows no 'Save Changes' alert and sends
//           nothing.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_045_<run> made by the test and deleted at the end. UP 19 = 'Edit upto Days (Sales Cash)' (default 365);
// UP 34 = 'Bill Party Name change allowed' (default F). TODO live: the exact labels.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

const UP19 = 'Edit upto Days (Sales Cash)';
const UP34 = 'Bill Party Name change allowed';

async function both(app: App, role: string, when: string): Promise<void> {
  const { values } = await up.readRights(app, role, [UP19, UP34]);
  expect(values[UP19], `${when}: UP 19 stays 10`).toBe('10');
  expect(values[UP34], `${when}: UP 34 stays Yes`).toBe('Yes');
}

test('Saved Common Rights survive later saves → role QA_UP_045_<run> → UP 19 = 10, UP 34 = Yes > Esc > Save > Update → menu tick > Update → Common Rights unchanged > Esc: no Save Changes, nothing sent → another Common Right > Esc > Save → UP 19 10, UP 34 Yes',
  { tag: ['@FE_UP_045', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_045', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('045');
  try {
    await up.createRole(app, role, 'QA FE_UP_045', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 1. set both > Esc > Save > Update
    await up.setRights(app, role, [[UP19, '10'], [UP34, 'Yes']], { update: true });
    await both(app, role, 'after 1');
    // 2. one menu tick > Update
    await up.changeRole(app, role, [['Master', 'Rack Master', up.COL.Create, true]]);
    await both(app, role, 'after a menu Update');
    // 3. Common Rights, no change, Esc: no question, nothing sent
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.watchSaves(app);
    expect(await up.closeCommonRights(app, 'No'), "Esc with no change: no 'Save Changes' alert").toBe(false);
    await app.assertRequests('UserConfiguration/UpdateRoleCommonrightsData == 0');
    await up.closeRole(app, 'No');
    // 4. a different Common Right > Esc > Save
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setRight(app, 'Pass Voucher on entry', await up.otherOption(app, 'Pass Voucher on entry'));
    await up.closeCommonRights(app, 'Yes');
    await up.closeRole(app, 'No');
    // 5. reopen
    await both(app, role, 'after another Common Right');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
