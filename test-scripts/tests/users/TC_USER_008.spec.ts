// TC_USER_008: Edit a predefined role   (P2, negative)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts; refusal text and the row's 'Clone' text as seen live on the garments tenant
// (backend/knowledge/e2e_specs/user-role-management.md, Locators). SAFETY: Operator is never saved; nothing is
// confirmed; the Clone link is only looked at, never clicked. Test data: none. Company: QA GST Billing General.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const REFUSAL = /Sorry, Pre-Defined Roles Can't Be Deletable Or Editable, Clone The Role Instead/i;

test('Edit a predefined role',
  { tag: ['@TC_USER_008', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_008', createsData: false });
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
    await app.useCompany(up.COMPANY);
  });

  await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
    await up.openRoles(app);
    await up.watchSaves(app);
  });

  await test.step("4-5. Click the row 'Operator' to select it; click its 'Edit/F3' icon (or press F3)", async () => {
    toasts = watchToasts(app);
    await up.clickRowButton(app, 'Operator', 'edit');   // selects the row first
  });

  await test.step('6. Read the message', async () => {
    await app.waitText(up.MSG.predefined);
    expect(`${await toasts()} ${await up.messages(app)}`, 'refusal toast').toMatch(REFUSAL);
    expect(await app.page.locator('ngb-modal-window:visible #txtrolenamep').count(), 'Role Configurations does not open for editing').toBe(0);
    await app.screenshot('TC_USER_008');
    await app.press('Escape', { note: 'Close the message' });
    await app.sleep(1.5);
  });

  await test.step("7. Look at the row's Action column for the 'Clone' link", async () => {
    await up.openRoles(app);
    // TODO live: the Clone element; the live plan lists it as the text 'Clone' in the row's Action column
    await app.assertVisible(`xpath=(${up.roleRowX('Operator')}//*[normalize-space()="Clone" or contains(@title,"Clone")])[1]`,
      { note: "'Clone' shown in Operator's Action column" });
    await app.assertRequests('UserConfiguration/RoleSave == 0');
  });

  await up.home(app);
});
