// FE_UP_007: Edit or delete a predefined role (Admin, Manager, Operator) is refused   (P1, Negative; Conflict)
// Expected: both refused with 'Sorry, Pre-defined roles can't be deletable or editable, clone the role instead' (live casing
//           'Sorry, Pre-Defined Roles Can't Be Deletable Or Editable, Clone The Role Instead'); nothing is sent to RoleSave.
// Conflict (sheet): the server does not repeat the guard (RL-02); not tested from the UI.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_007 + TC_USER_008). Module: users (User Power)
// SAFETY: nothing on a predefined role is confirmed. If a delete question comes instead of the refusal, it is answered No.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Predefined roles cannot be edited or deleted → Roles > Admin > Edit → refusal → close → Operator > Delete → refusal → close → no RoleSave request',
  { tag: ['@FE_UP_007', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_007', createsData: false });
  await app.useCompany(up.COMPANY);
  await up.openRoles(app);
  await up.watchSaves(app);

  // 1-2. Admin > Edit: refused
  await up.clickRowButton(app, 'Admin', 'edit');
  await app.waitText(up.MSG.predefined);
  await app.screenshot('FE_UP_007_edit');
  const editOpened = await app.page.locator('ngb-modal-window:visible #txtrolenamep').count();
  await app.press('Escape', { note: 'Close the message' });
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'OK' });
  await app.sleep(1.5);
  expect(editOpened, 'Role Configurations of Admin does not open').toBe(0);

  // 3-4. Operator > Delete: refused (never Yes on a delete question)
  await up.clickRowButton(app, 'Operator', 'delete');
  if (await app.page.getByText(up.MSG.askDelete).first().isVisible().catch(() => false)) {
    await app.click('ngb-modal-window #btnNo >> visible=true', { insideModal: true, note: 'Delete question on a predefined role: No' });
    throw new Error('Operator: the delete question came instead of the predefined-role refusal (answered No)');
  }
  await app.waitText(up.MSG.predefined);
  await app.screenshot('FE_UP_007_delete');
  await app.press('Escape', { note: 'Close the message' });
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'OK' });
  await app.sleep(1.5);
  await app.assertRequests('UserConfiguration/RoleSave == 0');
  await up.openRoles(app);
  expect(await up.roleCount(app, 'Operator'), 'Operator still listed').toBeGreaterThan(0);
});
