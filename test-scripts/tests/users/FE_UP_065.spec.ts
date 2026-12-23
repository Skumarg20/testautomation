// FE_UP_065: Menus omitted from the left list keep their saved state and cannot be granted on a new role   (P3, Edge; Conflict)
// Expected: these menus (Other Tools, Template Management, Data Management) are not offered on the screen; a new custom role
//           gets 0 for them (hidden) - product decision whether that is intended (open question Q5).
// The 'user with the role looks for these menus' check needs a second test user (Blocked part): TODO block below.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_065_<run> made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const OMITTED = ['Other Tools', 'Template Management', 'Data Management'];

test('Omitted menus cannot be granted → Roles > Create → left list has no Other Tools / Template Management / Data Management → Save → the new role has 0 for them',
  { tag: ['@FE_UP_065', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_065', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('065');
  try {
    await up.openRoles(app);
    await up.newRole(app);
    for (const m of OMITTED) {
      expect(await app.page.locator(`xpath=//ngb-modal-window//a[normalize-space()=${up.xq(m)}]`).filter({ visible: true }).count(), `${m} is not offered`).toBe(0);
    }
    await up.fillRole(app, role, 'QA FE_UP_065');
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.View, true);
    await up.saveRole(app);
    const snap = await up.readRole(app, role);
    expect(snap, 'RoleMenuData read').toBeTruthy();
    for (const m of OMITTED) {
      const r = up.menuRow(snap!, m);
      await app.note(`${m}: ${r ? JSON.stringify(r.flags) : 'not in RoleMenuData'}`);
      if (r) expect(Object.values(r.flags).some((v) => v === 1), `${m} has 0 on a new role`).toBe(false);
    }
    // TODO live (second user): a QA test user holding this role signs in and looks for Other Tools / Template Management /
    // Data Management in the side menu (expected hidden). Blocked: second test user needed.
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
