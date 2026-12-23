// TC_USER_007: Delete a predefined role (Admin, Operator, Manager)   (P2, negative)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts; refusal text as seen live on the garments tenant (case-blind match).
// SAFETY: a predefined role is never deleted or edited. If a delete question comes instead of the refusal, it is
// answered No and the test fails. Test data: none. Company: QA GST Billing General. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const MODAL = 'ngb-modal-window';
const REFUSAL = /Sorry, Pre-Defined Roles Can't Be Deletable Or Editable, Clone The Role Instead/i;

/** Select the predefined row, click its Delete icon: the refusal must come, never the delete question. */
async function deletePredefined(app: App, role: string): Promise<void> {
  const toasts = watchToasts(app);
  await up.clickRowButton(app, role, 'delete');   // selects the row first
  await app.sleep(1.5);
  if (await app.page.getByText(up.MSG.askDelete).first().isVisible().catch(() => false)) {
    await app.click(`${MODAL} #btnNo >> visible=true`, { insideModal: true, note: `Delete question on predefined ${role}: No` });
    throw new Error(`${role}: the delete question (Yes/No) opened instead of the predefined-role refusal (answered No)`);
  }
  await app.waitText(up.MSG.predefined);
  const said = `${await toasts()} ${await up.messages(app)}`;
  expect(said, `${role}: refusal toast`).toMatch(REFUSAL);
  expect(await app.page.getByText(up.MSG.askDelete).count(), `${role}: no delete question opens`).toBe(0);
  await app.screenshot(`TC_USER_007_${role}`);
  // never a Yes on anything while a predefined row is selected: the message is closed with Esc only
  await app.press('Escape', { note: 'Close the message' });
  await app.sleep(1.5);
}

test('Delete a predefined role (Admin, Operator, Manager)',
  { tag: ['@TC_USER_007', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_007', createsData: false });

  await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
    await app.useCompany(up.COMPANY);
  });

  await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
    await up.openRoles(app);
    await up.watchSaves(app);
  });

  await test.step("4-6. Click the row 'Operator' to select it; click its 'Delete' icon; read the message", async () => {
    await deletePredefined(app, 'Operator');
  });

  await test.step("7. Repeat for 'Manager' and 'Admin' (select the row first, then Delete)", async () => {
    await up.openRoles(app);
    await deletePredefined(app, 'Manager');
    await up.openRoles(app);
    await deletePredefined(app, 'Admin');
    await app.assertRequests('UserConfiguration/RoleSave == 0');
    await up.openRoles(app);
    for (const p of ['Admin', 'Operator', 'Manager']) expect(await up.roleCount(app, p), `${p} stays in the list`).toBeGreaterThan(0);
  });

  await up.home(app);
});
