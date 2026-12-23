// TC_USER_002: Reopen a new role   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts. Test data the script makes itself: the precondition role of TC_USER_001 is made
// here (QA_UP_USER_002_<run>, description 'QA test role - net sale only', Dashboard > Net Sale Full); the sheet's name
// QA-Role-<date>-<n> is written QA_UP_* because the role helpers only touch QA_UP_ roles (roles are per login).
// Company: QA GST Billing General (any QA company). Destructive: creates one role and deletes it at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Reopen a new role',
  { tag: ['@TC_USER_002', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_002', createsData: true });
  const role = up.roleName('USER_002');
  const desc = 'QA test role - net sale only';
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      // precondition (TC_USER_001): the role exists with name, description and Dashboard > Net Sale = Full
      await up.createRole(app, role, desc, [['Dashboard', 'Net Sale', up.COL.Full]]);
      await up.home(app);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
      await up.watchSaves(app);   // from here on nothing may be saved
    });

    await test.step('4-5. Click once on the row of QA-Role-<date>-<n> to select it; click the row\'s \'Edit/F3\' icon (or press F3)', async () => {
      await up.editRole(app, role);   // selects the row, then Edit; waits for 'Role Configurations'
    });

    await test.step("6. In 'Role Configurations' read 'Role *' and 'Description'", async () => {
      expect(await up.readNameDesc(app), "'Role *' and 'Description' show what was saved at create").toEqual({ name: role, desc });
      const modal = app.page.locator('ngb-modal-window:visible', { hasText: 'Role Configurations' }).last();
      await expect(modal.locator('xpath=.//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Update")]').first(),
        "the edit dialog shows 'F10 Update'").toBeVisible();
      await expect(modal.locator('xpath=.//button[contains(normalize-space(),"Common Rights")]').first(),
        "the edit dialog shows 'Common Rights'").toBeVisible();
      expect(await modal.locator('xpath=.//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]').count(),
        "no 'F10 Save' button on edit").toBe(0);
    });

    await test.step("7. Click 'Dashboard' on the left and look at the 'Net Sale' row", async () => {
      await up.showMenu(app, 'Dashboard');
      const rows = await up.gridRows(app);
      const net = await up.findRow(app, 'Net Sale');
      expect(net.flags.IsAll, "Dashboard > Net Sale 'Full' is ticked").toBe(true);
      const others = rows.filter((r) => r.index !== net.index && Object.values(r.flags).some(Boolean)).map((r) => r.name);
      expect(others, 'other Dashboard rows not ticked by the test stay unticked').toEqual([]);
    });

    await test.step("8. Press Esc ('Esc Close') without changing anything", async () => {
      const toasts = watchToasts(app);
      await up.closeRole(app, 'No', 'esc');   // a 'Save Changes' question, if any, is answered No
      await app.sleep(2);
      expect(await toasts(), 'closing with Esc shows no toast').toBe('');
      await app.assertRequests('UserConfiguration/RoleSave == 0');
      await app.screenshot('TC_USER_002');
    });
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); await up.home(app); });
  }
});
