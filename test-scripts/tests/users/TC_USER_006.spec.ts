// TC_USER_006: Save a role with no name   (P2, negative)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts. The flagged field = Angular class ng-invalid on #txtrolenamep (ai-projects plan
// UR-06: the app shows only a red icon, no text). Nothing is saved; the window is closed without saving.
// Company: QA GST Billing General. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Save a role with no name',
  { tag: ['@TC_USER_006', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_006', createsData: false });
  let total = 0;
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
    await app.useCompany(up.COMPANY);
  });

  await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
    await up.openRoles(app);
    total = await up.roleTotal(app);
  });

  await test.step("4. Click 'Create'", async () => {
    await up.newRole(app);
  });

  await test.step("5. Leave 'Role *' empty", async () => {
    await up.fillRole(app, '');
  });

  await test.step("6. Type 'no name test' in 'Description' and tick any one right (e.g. Dashboard > Net Sale Full)", async () => {
    await up.fillRole(app, null, 'no name test');
    await up.showMenu(app, 'Dashboard');
    await up.setFlag(app, 'Net Sale', up.COL.Full, true);
  });

  await test.step("7. Press F10 ('F10 Save')", async () => {
    await up.watchSaves(app);
    toasts = watchToasts(app);
    await up.saveRole(app, { expectSaved: false });
  });

  await test.step("8. Look at the dialog and the 'Role *' field", async () => {
    await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Role Configurations")]]', { note: 'the dialog stays open' });
    await expect(app.page.locator('ngb-modal-window #txtrolenamep').first(), "the 'Role *' field is flagged invalid").toHaveClass(/ng-invalid/);
    expect(await toasts(), 'no toast / message text is shown').toBe('');
    await app.assertRequests('UserConfiguration/RoleSave == 0');
    await app.screenshot('TC_USER_006');
  });

  await test.step('9. Press Esc to close', async () => {
    await up.closeRole(app, 'No', 'esc');
    await up.openRoles(app);
    expect(await up.roleTotal(app), 'no new row appears in the Roles grid').toBe(total);
  });

  await up.home(app);
});
