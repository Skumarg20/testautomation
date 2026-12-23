// TC_USER_004: Edit a role: change description, grant Ledger Master Full, "Update"   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts. Test data the script makes itself: the precondition role of TC_USER_001
// (QA_UP_USER_004_<run>, 'QA test role - net sale only', Dashboard > Net Sale Full); the sheet's QA-Role-<date>-<n> is
// written QA_UP_* because the role helpers only touch QA_UP_ roles (roles are per login). Never a predefined role.
// Not covered: the sheet's last expected 'a user holding this role gets the new rights only after logging in again'
// needs a second, limited login (none on the QA tenant: see TC_USER_014, skipped).
// Company: QA GST Billing General. Destructive: creates, edits and deletes its own role.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Edit a role: change description, grant Ledger Master Full, "Update"',
  { tag: ['@TC_USER_004', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_004', createsData: true });
  const role = up.roleName('USER_004');
  const edited = 'QA test role - edited';
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      await up.createRole(app, role, 'QA test role - net sale only', [['Dashboard', 'Net Sale', up.COL.Full]]);
      await up.home(app);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
    });

    await test.step("4. Click the row of QA-Role-<date>-<n> to select it, then click 'Edit/F3'", async () => {
      await up.editRole(app, role);
    });

    await test.step("5. Change 'Description' to 'QA test role - edited'", async () => {
      await up.fillRole(app, null, edited);
    });

    await test.step("6. Click 'Master' on the left and tick 'Full' on the 'Ledger Master' row", async () => {
      await up.showMenu(app, 'Master');
      await up.setFlag(app, 'Ledger Master', up.COL.Full, true);
    });

    await test.step("7. Press F10 ('F10 Update')", async () => {
      const toasts = watchToasts(app);
      await up.saveRole(app);   // waits for 'Role Saved Successfully'
      expect(await toasts(), "toast 'Role Saved Successfully' after F10 Update").toMatch(/Role Saved Successfully/i);
    });

    await test.step("8. Wait for the dialog to close, select the same row again and click 'Edit/F3'", async () => {
      await expect(app.page.locator('ngb-modal-window:visible', { hasText: 'Role Configurations' }), 'the dialog closes').toHaveCount(0);
      await up.openRoles(app);
      await app.assertVisible(`xpath=${up.roleRowX(role)}//div[normalize-space()=${up.xq(edited)}]`,
        { note: "grid row shows Description 'QA test role - edited'" });
      await up.editRole(app, role);
    });

    await test.step('9. Check Description and Master > Ledger Master, then press Esc', async () => {
      expect((await up.readNameDesc(app)).desc, 'Description kept').toBe(edited);
      const lm = await up.flagsOf(app, 'Master', 'Ledger Master');
      expect(lm.IsAll, 'Ledger Master Full').toBe(true);
      expect(lm.IsAdd, 'Ledger Master Create').toBe(true);
      expect(lm.IsEdit, 'Ledger Master Edit').toBe(true);
      expect(lm.IsDelete, 'Ledger Master Delete').toBe(true);
      expect(lm.IsExport, 'Ledger Master Export').toBe(true);
      expect((await up.flagsOf(app, 'Dashboard', 'Net Sale')).IsAll, 'the old Dashboard > Net Sale right is still ticked').toBe(true);
      await app.screenshot('TC_USER_004');
      await up.closeRole(app, 'No', 'esc');
    });
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); await up.home(app); });
  }
});
