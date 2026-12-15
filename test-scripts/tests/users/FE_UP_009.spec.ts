// FE_UP_009: Edit/Delete icon of a role that is not the grid's selected row acts on the previously selected row   (P1, Negative; Conflict)
// Expected: Role Configurations of QA_UP_B_<run> opens. Live finding UR-09 (sheet): the icon acts on the previously selected
//           row - a P1 risk because the admin may save powers into the wrong role. What opened is logged and shot.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_009). Module: users (User Power)
// Company QA GST Billing General; roles QA_UP_A_<run> and QA_UP_B_<run> made by the test; closed without saving; deleted.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Edit icon of an unselected row → roles QA_UP_A/B_<run> → click row A (selected) → Edit icon on row B → Role Configurations shows QA_UP_B_<run> → close without saving',
  { tag: ['@FE_UP_009', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_009', createsData: true });
  await app.useCompany(up.COMPANY);
  const a = up.roleName('A_009');
  const b = up.roleName('B_009');
  try {
    await up.createRole(app, a, 'QA FE_UP_009 A', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.createRole(app, b, 'QA FE_UP_009 B', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);

    // 1-2. select row A, then the Edit icon of row B (row B not selected first)
    await up.selectRole(app, a);
    await up.clickRowButton(app, b, 'edit', { select: false });
    await app.sleep(2);

    // 3. what opened
    const shown = await up.readNameDesc(app);
    const msg = await up.messages(app);
    await app.note(`Edit icon of ${b} (row ${a} selected): window shows name='${shown.name}'; messages: ${msg.slice(0, 200)}`);
    await app.screenshot('FE_UP_009');
    expect(shown.name, `Role Configurations of ${b} opens (UR-09: it may act on ${a})`).toBe(b);
  } finally {
    // 4. close without saving; 5. delete both roles
    await app.cleanup(async () => {
      await up.closeRole(app, 'No');
      await up.removeRoles(app, [a, b]);
    });
  }
});
