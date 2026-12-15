// FE_UP_006: Save a role with no name is refused   (P2, Negative)
// Expected: dialog stays open; the Role field is flagged; no RoleSave request is sent; no role is created.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_006). Module: users (User Power)
// Company QA GST Billing General. Nothing is saved; the window is closed without saving. The flagged field is the
// Angular class ng-invalid on #txtrolenamep (e2e_scripts role_configuration.py: the app shows only an icon).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Role without a name is refused → Roles > Create → Role empty, Dashboard > Net Sale View → F10 Save → dialog stays open, Role field flagged, no RoleSave request, no new role',
  { tag: ['@FE_UP_006', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_006', createsData: false });
  await app.useCompany(up.COMPANY);
  await up.openRoles(app);
  const total = await up.roleTotal(app);
  await up.newRole(app);
  await up.fillRole(app, '');
  await up.showMenu(app, 'Dashboard');
  await up.setFlag(app, 'Net Sale', up.COL.View, true);
  await up.watchSaves(app);
  await up.saveRole(app, { expectSaved: false });

  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Role Configurations")]]', { note: 'the dialog stays open' });
  await expect(app.page.locator('ngb-modal-window #txtrolenamep').first(), 'the Role field is flagged').toHaveClass(/ng-invalid/);
  await app.assertRequests('UserConfiguration/RoleSave == 0');
  await app.screenshot('FE_UP_006');
  await up.closeRole(app, 'No');
  await up.openRoles(app);
  expect(await up.roleTotal(app), 'no role is created').toBe(total);
});
