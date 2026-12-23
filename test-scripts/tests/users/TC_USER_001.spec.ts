// TC_USER_001: Create a role with a name, description and one right (Dashboard > Net Sale, Full)   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts (selectors from the live-verified TC_CACC_082 run and the garments-tenant page objects).
// Test data the script makes itself: a NEW role per run. The sheet's name QA-Role-<date>-<n> is written as
// QA_UP_USER_001_<run>: the role helpers only ever touch roles named QA_UP_* (roles are per login, shared by every company).
// Company: QA GST Billing General (any QA company; roles are not trade-specific).
// Destructive: creates one role and deletes it at the end. Predefined roles are only read (counted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Create a role with a name, description and one right (Dashboard > Net Sale, Full)',
  { tag: ['@TC_USER_001', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_001', createsData: true });
  const role = up.roleName('USER_001');
  const desc = 'QA test role - net sale only';
  const predefinedBefore: Record<string, number> = {};
  let toasts: () => Promise<string> = async () => '';
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
      for (const p of up.PREDEFINED) predefinedBefore[p] = await up.roleCount(app, p);
      expect(await up.roleCount(app, role), 'the new role name is not in the Roles list yet').toBe(0);
    });

    await test.step("4. Click 'Create'; the 'Role Configurations' dialog opens", async () => {
      await up.newRole(app);   // waits for 'Role Configurations'
    });

    await test.step("5-6. In 'Role *' type QA-Role-<date>-<n>; in 'Description' type 'QA test role - net sale only'", async () => {
      await up.fillRole(app, role, desc);
    });

    await test.step("7-8. In the menu list on the left click 'Dashboard'; in the rights grid find the row 'Net Sale' and tick its first checkbox 'Full'", async () => {
      await up.showMenu(app, 'Dashboard');
      await up.setFlag(app, 'Net Sale', up.COL.Full, true);
      expect((await up.rowFlags(app, 'Net Sale')).IsAll, 'Net Sale Full is ticked').toBe(true);
    });

    await test.step("9. Press F10 (button 'F10 Save')", async () => {
      toasts = watchToasts(app);
      await up.saveRole(app);   // waits for 'Role Saved Successfully'
      expect(await toasts(), "toast 'Role Saved Successfully'").toMatch(/Role Saved Successfully/i);
      expect(await app.page.locator('ngb-modal-window:visible', { hasText: 'Role Configurations' }).count(),
        'the Role Configurations dialog closes').toBe(0);
    });

    await test.step('10. Look at the Roles grid', async () => {
      await up.openRoles(app);
      expect(await up.roleCount(app, role), 'one new row with the role name').toBe(1);
      await app.assertVisible(`xpath=${up.roleRowX(role)}//div[normalize-space()=${up.xq(desc)}]`, { note: 'listed with its description' });
      // S.No. is the first column of the grid (TODO live: aria-colindex of the S.No. cell)
      const sno = (await app.page.locator(`xpath=(${up.roleRowX(role)}//div[@role="gridcell"][@aria-colindex="1"])[1]`).innerText()).trim();
      expect(sno, 'the row is numbered (S.No.)').toMatch(/^\d+$/);
      expect(await toasts(), 'no error message').not.toMatch(/error|exception|wrong|failed/i);
      for (const p of up.PREDEFINED) expect(await up.roleCount(app, p), `predefined role ${p} unchanged`).toBe(predefinedBefore[p]);
      await app.screenshot('TC_USER_001');
    });
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); await up.home(app); });
  }
});
