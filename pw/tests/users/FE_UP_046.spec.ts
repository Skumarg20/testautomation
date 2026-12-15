// FE_UP_046: Common Rights: Esc then 'don't save' keeps the old values   (P1, Functional)
// Expected: no UpdateRoleCommonrightsData request; Display Balance of shows the old value.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_046_<run> made by the test and deleted at the end. TODO live: the don't-save button of 'Save Changes' (#btnNo).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const RIGHT = 'Display Balance of';

test("Don't save keeps the Common Right → role QA_UP_046_<run> → Edit > Common Rights → change Display Balance of → Esc → Save Changes: don't save → close the role without Update → reopen > Common Rights → old value, no UpdateRoleCommonrightsData",
  { tag: ['@FE_UP_046', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_046', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('046');
  try {
    await up.createRole(app, role, 'QA FE_UP_046', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    const old = await up.readRight(app, RIGHT);
    await up.watchSaves(app);
    await up.setRight(app, RIGHT, await up.otherOption(app, RIGHT));
    expect(await up.closeCommonRights(app, 'No'), "'Save Changes' asked").toBe(true);
    await up.closeRole(app, 'No');
    await app.assertRequests('UserConfiguration/UpdateRoleCommonrightsData == 0');
    const { values } = await up.readRights(app, role, [RIGHT]);
    expect(values[RIGHT], 'Display Balance of shows the old value').toBe(old);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
