// FE_UP_050: Configure (More Rights) popup of a menu row saves only its powers and keeps Common Rights   (P2, Functional)
// Expected: UP 17 changed; every other power (Common Rights and other rows' Configure powers) unchanged.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_050_<run> made by the test and deleted at the end.
// TODO live: the Configure button of a grid row (assumed a button 'Configure' in the row) and the label of UP 17
// 'Allow to modify Rate and Discount' in its popup.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const UP17 = 'Allow to modify Rate and Discount';

test('Configure popup saves only its power → role QA_UP_050_<run> → Edit → Sale > Bill > Configure → Allow to modify Rate and Discount changed > Esc > Save → Common Rights unchanged → reopen: only UP 17 differs from the snapshot',
  { tag: ['@FE_UP_050', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_050', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('050');
  try {
    await up.createRole(app, role, 'QA FE_UP_050', [['Sale', 'Bill', up.COL.View]]);
    await up.openRoles(app);
    const before = await up.editRole(app, role);
    // 1. Sale > Configure on Bill
    await up.showMenu(app, 'Sale');
    const row = await up.findRow(app, 'Bill');
    await app.click(`xpath=(//ngb-modal-window//div[@role="row"][@row-index="${row.index}"]//*[self::button or self::a][contains(normalize-space(),"Configure") or contains(@title,"Configure")])[1]`,
      { insideModal: true, note: 'Configure on Sale > Bill' });
    await app.sleep(2);
    // 2. change UP 17 > Esc > Save
    const want = await up.otherOption(app, UP17);
    await up.setRight(app, UP17, want);
    expect(await up.closeCommonRights(app, 'Yes'), "'Save Changes' asked").toBe(true);
    // 3. Common Rights: look, Esc
    await up.openCommonRights(app);
    await app.screenshot('FE_UP_050_common_rights');
    await up.closeCommonRights(app, 'No');
    await up.closeRole(app, 'No');
    // 4. reopen, compare
    const after = await up.readRole(app, role);
    expect(before && after, 'RoleMenuData read').toBeTruthy();
    const diff = up.diffRoleData(before!, after!);
    await app.note(`changes: ${diff.join('; ')}`);
    expect(up.touched(diff).rights, 'only UP 17 changed').toEqual(['17']);
    expect(up.touched(diff).menus, 'menu rights unchanged').toEqual([]);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
