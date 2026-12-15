// FE_UP_043: Change one Common Right and save: every other Common Right keeps its value   (P1, Functional)
// Expected: only UP 54 (Back Date Billing Allowed) changed; Display Balance of, Bill Party Name change allowed, Edit upto
//           Days = 7 and the two series are unchanged, also after re-login.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_043_<run> made by the test; its Common Rights are first set to non-default values; deleted at the end.
// TODO live: Common Rights labels / option texts ('Debtors' may read 'Sundry Debtors'), the Series Allowed picker.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

const KEEP = ['Display Balance of', 'Bill Party Name change allowed', 'Edit upto Days (Sales Credit)', 'Series Allowed'];
const UP54 = 'Back Date Billing Allowed';

test('One Common Right changes alone → role QA_UP_043_<run> with Display Balance of Debtors, Bill Party Name change allowed Yes, Edit upto Days (Sales Credit) 7, 2 series → Common Rights: only Back Date Billing Allowed → Esc > Save > Update → reopen: only UP 54 differs → sign out/in → same',
  { tag: ['@FE_UP_043', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_043', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('043');
  try {
    await up.createRole(app, role, 'QA FE_UP_043', [['Dashboard', 'Net Sale', up.COL.View]]);
    // precondition: non-default Common Rights
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setRight(app, 'Display Balance of', 'Debtors');
    await up.setRight(app, 'Bill Party Name change allowed', 'Yes');
    await up.setRight(app, 'Edit upto Days (Sales Credit)', '7');
    await up.setSeries(app, 'Series Allowed', 2);
    await up.closeCommonRights(app, 'Yes');
    await up.saveRole(app);
    const { values: kept, snap: before } = await up.readRights(app, role, [...KEEP, UP54]);
    expect(kept['Edit upto Days (Sales Credit)'], 'precondition stored').toBe('7');

    // 1-4. only Back Date Billing Allowed; Esc > Save; Update
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    const want = await up.otherOption(app, UP54);
    await up.setRight(app, UP54, want);
    expect(await up.closeCommonRights(app, 'Yes'), "'Save Changes' asked").toBe(true);
    await up.saveRole(app);

    const check = async (a: App, when: string) => {
      const { values, snap } = await up.readRights(a, role, [...KEEP, UP54]);
      expect(values[UP54], `${when}: Back Date Billing Allowed changed`).toBe(want);
      for (const l of KEEP) expect(values[l], `${when}: ${l} unchanged`).toBe(kept[l]);
      expect(before && snap, 'RoleMenuData read').toBeTruthy();
      const t = up.touched(up.diffRoleData(before!, snap!));
      await app.note(`${when}: Common Rights changed: ${t.rights.join(', ')}`);
      expect(t.rights, `${when}: only UP 54 changed`).toEqual(['54']);
    };
    await check(app, 'after save');
    await app.relogin({ note: 'Sign out and in' });
    await check(app, 'after re-login');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
