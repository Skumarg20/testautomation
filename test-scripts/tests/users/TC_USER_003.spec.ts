// TC_USER_003: Tick "Full" for one screen (Master > Ledger Master)   (P2)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps built on lib/userPowerSteps.ts. Nothing is saved: the new-role dialog is closed with Esc (a 'Save Changes'
// question, if asked, is answered No). Test data: none. Company: QA GST Billing General (any QA company).
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

test('Tick "Full" for one screen (Master > Ledger Master)',
  { tag: ['@TC_USER_003', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_003', createsData: false });
  let total = 0;

  await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
    await app.useCompany(up.COMPANY);
  });

  await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
    await up.openRoles(app);
    total = await up.roleTotal(app);
    await up.watchSaves(app);
  });

  await test.step("4. Click 'Create'; 'Role Configurations' opens", async () => {
    await up.newRole(app);
  });

  await test.step("5-6. In the menu list on the left click 'Master'; find the row 'Ledger Master' in the rights grid", async () => {
    await up.showMenu(app, 'Master');
    const lm = await up.findRow(app, 'Ledger Master');
    expect(Object.values(lm.flags).some(Boolean), 'a new role starts with Ledger Master unticked').toBe(false);
  });

  await test.step("7. Tick its first checkbox 'Full'", async () => {
    await up.clickFlag(app, 'Ledger Master', up.COL.Full);
  });

  await test.step('8. Look at the Create, Edit, Delete and Export checkboxes of the same row', async () => {
    const rows = await up.gridRows(app);
    const lm = await up.findRow(app, 'Ledger Master');
    expect(lm.flags.IsAll, 'Full ticked').toBe(true);
    expect(lm.flags.IsAdd, 'Full also ticks Create').toBe(true);
    expect(lm.flags.IsEdit, 'Full also ticks Edit').toBe(true);
    expect(lm.flags.IsDelete, 'Full also ticks Delete').toBe(true);
    expect(lm.flags.IsExport, 'Full also ticks Export').toBe(true);
    const im = await up.findRow(app, 'Item Master');
    expect(Object.values(im.flags).some(Boolean), 'Item Master is not ticked').toBe(false);
    const others = rows.filter((r) => r.index !== lm.index && Object.values(r.flags).some(Boolean)).map((r) => r.name);
    expect(others, 'no other row is ticked').toEqual([]);
    await app.screenshot('TC_USER_003');
  });

  await test.step("9. Press Esc ('Esc Close') to close without saving", async () => {
    const toasts = watchToasts(app);
    await up.closeRole(app, 'No', 'esc');
    await app.sleep(2);
    expect(await toasts(), 'nothing is saved: no toast').toBe('');
    await app.assertRequests('UserConfiguration/RoleSave == 0');
    await up.openRoles(app);
    expect(await up.roleTotal(app), 'no new role in the grid after Esc').toBe(total);
  });

  await up.home(app);
});
