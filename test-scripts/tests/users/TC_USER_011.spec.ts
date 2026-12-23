// TC_USER_011: Create a second role with the same name   (P2, boundary; NEEDS DECISION)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The sheet's expected is a pending business decision: 'today the app saves it (Role Saved Successfully) and two rows
// share one name' (seen live, UR-11); 'if names must be unique, a duplicate-name message must appear'. The spec asserts
// the sheet's stated behaviour of today.
// QUESTION: are role names meant to be unique? If yes, flip the two asserts of step 7-8 (duplicate-name message, one row).
// Test data the script makes itself: role QA_UP_USER_011_<run> (the sheet's QA-Role-<date>-<n>, QA_UP_ for the helpers);
// every row with that name is deleted at the end (step 9). Company: QA GST Billing General.
// Destructive: creates and deletes its own roles.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Create a second role with the same name',
  { tag: ['@TC_USER_011', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_011', createsData: true });
  const role = up.roleName('USER_011');
  let said = '';
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      // precondition: a role made by the test exists
      await up.createRole(app, role, 'QA TC_USER_011 first', [['Dashboard', 'Net Sale', up.COL.Full]]);
      await up.home(app);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
      expect(await up.roleCount(app, role), 'precondition: one role with the name').toBe(1);
    });

    await test.step("4. Click 'Create'", async () => {
      await up.newRole(app);
    });

    await test.step("5-6. In 'Role *' type exactly the same name QA-Role-<date>-<n>; type any description, tick Dashboard > Net Sale Full", async () => {
      await up.fillRole(app, role, 'QA TC_USER_011 second');
      await up.showMenu(app, 'Dashboard');
      await up.setFlag(app, 'Net Sale', up.COL.Full, true);
    });

    await test.step("7. Press F10 ('F10 Save')", async () => {
      const toasts = watchToasts(app);
      await up.saveRole(app, { expectSaved: false });
      await app.sleep(2);
      said = `${await toasts()} ${await up.messages(app)}`;
      await app.note(`second save of the same name: ${said}`);
      expect(said, "today the app saves it: 'Role Saved Successfully'").toMatch(/Role Saved Successfully/i);
    });

    await test.step('8. Look at the Roles grid', async () => {
      await up.home(app);
      await up.openRoles(app);
      await app.screenshot('TC_USER_011');
      expect(await up.roleCount(app, role), 'today: two rows share one name').toBe(2);
    });
  } finally {
    await test.step('9. Clean up: delete every row with that name (select row, Delete, Yes)', async () => {
      await app.cleanup(async () => {
        await up.removeRoles(app, [role]);   // loops while a row with the name is listed
        await up.openRoles(app);
        expect(await up.roleCount(app, role), 'no row with the test name is left').toBe(0);
        await up.home(app);
      });
    });
  }
});
