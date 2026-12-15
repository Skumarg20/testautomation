// FE_UP_054: A new role starts with Operator default Common Rights; Common Rights button appears only after the first Save   (P2)
// Expected: no Common Rights button before the first Save (shown only for a saved role); after Save the role shows Operator
//           defaults (e.g. Edit upto Days 365, Pass Voucher on entry F).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_NEW_<run> made by the test and deleted at the end. TODO live: how F shows in the popup (assumed 'No') and which
// 'Edit upto Days' label (Sales Credit used).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('New role: Operator defaults, Common Rights only after Save → Roles > Create: no Common Rights button → name, one right, Save → Edit > Common Rights → Edit upto Days 365, Pass Voucher on entry No (F), Back Date Billing Allowed noted',
  { tag: ['@FE_UP_054', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_054', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('NEW');
  try {
    await up.openRoles(app);
    await up.newRole(app);
    expect(await app.page.locator('xpath=//ngb-modal-window//button[contains(normalize-space(),"Common Rights")]').filter({ visible: true }).count(),
      'no Common Rights button before the first Save').toBe(0);
    await up.fillRole(app, role, 'QA FE_UP_054');
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.View, true);
    await up.saveRole(app);
    const { values } = await up.readRights(app, role, ['Edit upto Days (Sales Credit)', 'Back Date Billing Allowed', 'Pass Voucher on entry']);
    expect(values['Edit upto Days (Sales Credit)'], 'Edit upto Days default 365').toBe('365');
    expect(values['Pass Voucher on entry'], 'Pass Voucher on entry default F').toMatch(/^(No|F)$/i);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
