// TC_USER_009: Click the Edit (or Delete) icon of a custom role that is not the grid's selected row   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Known defect D-UR-1 (sheet precondition): this case is expected to FAIL today - the icon acts on the previously selected
// row. The sheet's EXPECTED (the icon acts on its own row) is asserted (soft, so the Delete icon and the select-first
// control are checked too); the failure is the defect.
// Step 4 'Reload ... or click a predefined row (Operator) last': both are done (reload, then Operator selected), so an
// icon that acts on the selected row shows the predefined-role refusal - never an edit or delete of Operator.
// SAFETY: every delete question is answered No; nothing is saved.
// Test data the script makes itself: role QA_UP_USER_009_<run> (sheet: 'a role made by the test'), deleted at the end.
// Company: QA GST Billing General. Destructive: creates and deletes its own role.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const MODAL = 'ngb-modal-window';
const REFUSAL = /Pre-Defined Roles Can't Be Deletable Or Editable/i;

test('Click the Edit (or Delete) icon of a custom role that is not the grid\'s selected row',
  { tag: ['@TC_USER_009', '@p2', '@users', '@user-power', '@defect'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_009', createsData: true });
  const role = up.roleName('USER_009');
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      await up.createRole(app, role, 'QA TC_USER_009', [['Dashboard', 'Net Sale', up.COL.Full]]);
      await up.home(app);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
      await up.watchSaves(app);
    });

    await test.step('4. Reload the page (F5) so no row is selected, or click a predefined row (Operator) last', async () => {
      await app.reload();
      await up.openRoles(app);
      await up.selectRole(app, 'Operator');
    });

    await test.step("5-6. Without clicking the test role's row first, click 'Edit/F3' directly in that row's Action column; note what opens", async () => {
      const toasts = watchToasts(app);
      await up.clickRowButton(app, role, 'edit', { select: false });
      await app.sleep(2);
      const shown = await up.readNameDesc(app);
      const said = `${await toasts()} ${await up.messages(app)}`;
      await app.screenshot('TC_USER_009_edit');
      expect.soft(shown.name, 'Role Configurations opens for THAT role (D-UR-1: acts on the previously selected row)').toBe(role);
      expect.soft(said, 'no predefined-role refusal for a custom role').not.toMatch(REFUSAL);
      await up.home(app);   // closes whatever opened without saving
    });

    await test.step("7. Repeat with the 'Delete' icon of the same row (answer 'No' if a question appears)", async () => {
      await up.openRoles(app);
      await up.selectRole(app, 'Operator');
      const toasts = watchToasts(app);
      await up.clickRowButton(app, role, 'delete', { select: false });
      await app.sleep(2);
      const asked = await app.page.getByText(up.MSG.askDelete).first().isVisible().catch(() => false);
      const said = `${await toasts()} ${await up.messages(app)}`;
      await app.screenshot('TC_USER_009_delete');
      if (asked) await app.click(`${MODAL} #btnNo >> visible=true`, { insideModal: true, note: 'No' });
      else await app.press('Escape', { note: 'Close the message' });
      await app.sleep(1.5);
      // Operator (the selected row) would give the refusal: the question proves the icon acted on the test role
      expect.soft(asked, 'the delete question is for THAT role').toBe(true);
      expect.soft(said, 'no predefined-role refusal for a custom role').not.toMatch(REFUSAL);
      await up.openRoles(app);
      expect(await up.roleCount(app, role), "answer 'No' keeps the role").toBe(1);
      expect(await up.roleCount(app, 'Operator'), 'Operator untouched').toBeGreaterThan(0);
      // sheet expected: 'Selecting the row first and clicking again works'
      await up.editRole(app, role);   // selects the row, then Edit
      expect((await up.readNameDesc(app)).name, 'selected first: Role Configurations of the test role opens').toBe(role);
      await up.closeRole(app, 'No', 'esc');
      await app.assertRequests('UserConfiguration/RoleSave == 0');
    });
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); await up.home(app); });
  }
});
