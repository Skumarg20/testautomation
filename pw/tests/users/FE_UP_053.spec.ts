// FE_UP_053: Clone copies the source role's Common Rights and the menu rights shown on screen   (P1, Functional)
// Expected: clone has the source's Common Rights exactly and the source's menu rights except Sale > Bill Print; the source
//           role is untouched.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// QA_UP_SRC_<run> (Common Rights Display Balance of = Debtors, Edit upto Days (Receipt) = 3; Sale > Bill View + Print,
// Master > Rack Master Create) and the clone QA_UP_CLN_<run> are made by the test and deleted at the end.
// TODO live: the Clone icon of the role row; the Common Rights labels / option texts.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Clone copies the role → QA_UP_SRC_<run> with non-default Common Rights and menu ticks → Clone → QA_UP_CLN_<run>, untick Sale > Bill Print → Save → clone: same Common Rights, same menu rights except Bill Print → source unchanged',
  { tag: ['@FE_UP_053', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_053', createsData: true });
  await app.useCompany(up.COMPANY);
  const src = up.roleName('SRC');
  const cln = up.roleName('CLN');
  try {
    await up.createRole(app, src, 'QA FE_UP_053 source', [['Sale', 'Bill', up.COL.View], ['Sale', 'Bill', up.COL.Print], ['Master', 'Rack Master', up.COL.Create]]);
    await up.setRights(app, src, [['Display Balance of', 'Debtors'], ['Edit upto Days (Receipt)', '3']]);
    const srcBefore = await up.readRole(app, src);

    // 1-3. Clone, new name, untick Bill Print, Save
    await up.openRoles(app);
    await up.clickRowButton(app, src, 'clone');
    await app.waitText('Role Configurations');
    await app.sleep(2);
    await up.fillRole(app, cln);
    await up.showMenu(app, 'Sale');
    await up.setFlag(app, 'Bill', up.COL.Print, false);
    await up.saveRole(app);

    // 4-6. compare
    await up.openRoles(app);
    expect(await up.roleCount(app, cln), 'clone listed').toBe(1);
    const clone = await up.readRole(app, cln);
    const srcAfter = await up.readRole(app, src);
    expect(srcBefore && clone && srcAfter, 'RoleMenuData read').toBeTruthy();
    expect(clone!.rights, "clone has the source's Common Rights exactly").toEqual(srcBefore!.rights);
    const bill = up.menuRow(srcBefore!, 'Bill', 'Sale')!;
    const diff = up.diffRoleData(srcBefore!, clone!).filter((d) => d.startsWith('menu '));
    await app.note(`clone vs source: ${diff.join('; ')}`);
    expect(diff, 'menu rights equal the source except Sale > Bill Print').toEqual([`menu ${bill.text}#${bill.id} IsPrint 1->0`]);
    expect(up.diffRoleData(srcBefore!, srcAfter!), 'source role untouched').toEqual([]);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [cln, src]); });
  }
});
