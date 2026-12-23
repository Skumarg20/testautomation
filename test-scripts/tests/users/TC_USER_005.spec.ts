// TC_USER_005: Delete a role made by the test   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts (#btnYes / #btnNo of the delete question: TC_CACC_082 live + helper).
// Test data the script makes itself: role QA_UP_USER_005_<run> (no user has it); the sheet's QA-Role-<date>-<n> is
// written QA_UP_* because the role helpers only touch QA_UP_ roles. The sheet's '(Clicking No instead must keep the
// role)' is checked first: Delete > No > still listed, then Delete > Yes.
// Company: QA GST Billing General. Destructive: creates and deletes its own role.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const MODAL = 'ngb-modal-window';

test('Delete a role made by the test',
  { tag: ['@TC_USER_005', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_005', createsData: true });
  const role = up.roleName('USER_005');
  let total = 0;
  let toasts: () => Promise<string> = async () => '';
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      await up.createRole(app, role, 'QA TC_USER_005', [['Dashboard', 'Net Sale', up.COL.Full]]);
      await up.home(app);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
      total = await up.roleTotal(app);
      expect(await up.roleCount(app, role), 'the test role is listed').toBe(1);
    });

    await test.step("4-6. Click the row of QA-Role-<date>-<n> to select it; click the row's 'Delete' icon; read the question shown", async () => {
      // the sheet's '(Clicking No instead must keep the role)': first No ...
      await up.clickRowButton(app, role, 'delete');
      await app.waitText(up.MSG.askDelete);
      await expect(app.page.getByText(/Do you want to delete selected role \?/i).first(), "question 'Do you want to delete selected role ?'").toBeVisible();
      await expect(app.page.locator(`${MODAL} #btnYes:visible`), 'button Yes').toHaveCount(1);
      await expect(app.page.locator(`${MODAL} #btnNo:visible`), 'button No').toHaveCount(1);
      await app.click(`${MODAL} #btnNo >> visible=true`, { insideModal: true, note: 'No' });
      await app.sleep(2);
      await up.openRoles(app);
      expect(await up.roleCount(app, role), "clicking 'No' keeps the role").toBe(1);
      // ... then the delete again, up to the question
      await up.clickRowButton(app, role, 'delete');
      await app.waitText(up.MSG.askDelete);
    });

    await test.step("7. Click 'Yes'", async () => {
      toasts = watchToasts(app);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes, delete' });
      await app.waitText(up.MSG.deleted);
      expect(await toasts(), "toast 'Delete Successfully'").toMatch(/Delete Successfully/i);
    });

    await test.step('8. Look at the Roles grid', async () => {
      await up.openRoles(app);
      expect(await up.roleCount(app, role), 'the role is no longer listed').toBe(0);
      expect(await up.roleTotal(app), 'only that row left: other roles unchanged').toBe(total - 1);
      for (const p of up.PREDEFINED) expect(await up.roleCount(app, p), `${p} still listed`).toBeGreaterThan(0);
      await app.screenshot('TC_USER_005');
    });
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); await up.home(app); });
  }
});
