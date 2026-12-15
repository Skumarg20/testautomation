// FE_UP_035: Ticking a child row also ticks its parent row; after Update the parent tick is kept   (P1, Functional; Conflict)
// Expected: child and parent View both ticked after reopen and the report is reachable from the menu.
// Conflict (sheet): suspected bug RL-04 - on an EXISTING role the auto-ticked parent is not in changedModels, so its tick
// may not be saved. This spec edits an existing role on purpose.
// Data: the sheet says 'Accounts Report > a group row and one child report (e.g.)'; the parent/child pair used is the one
// seen live (TC_CACC_082): Statutory Report > GST Report (parent) > GSTR-3B (child).
// Step 5 (a QA test user opens the report menu) needs a second test user: TODO block below (Blocked part).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Child tick ticks and keeps the parent → existing role QA_UP_035_<run> (parent and children off) → Edit → Statutory Report > GSTR-3B View → GST Report View ticked → Update → reopen → GSTR-3B and GST Report View ticked',
  { tag: ['@FE_UP_035', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_035', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('035');
  try {
    await up.createRole(app, role, 'QA FE_UP_035', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.showMenu(app, 'Statutory Report');
    expect((await up.rowFlags(app, 'GST Report')).IsView, 'precondition: parent View off').toBe(false);
    await up.setFlag(app, 'GSTR-3B', up.COL.View, true);
    expect((await up.rowFlags(app, 'GST Report')).IsView, 'the parent row gets View on the screen').toBe(true);
    await up.saveRole(app);

    await up.openRoles(app);
    const snap = await up.editRole(app, role);
    const child = await up.flagsOf(app, 'Statutory Report', 'GSTR-3B');
    const parent = await up.rowFlags(app, 'GST Report');
    await app.note(`after reopen: GSTR-3B ${JSON.stringify(child)}, GST Report ${JSON.stringify(parent)}; RoleMenuData GST Report ${JSON.stringify(snap ? up.menuRow(snap, 'GST Report')?.flags : null)}`);
    await app.screenshot('FE_UP_035');
    expect(child.IsView, 'child View kept').toBe(true);
    expect(parent.IsView, 'parent View kept (RL-04 suspects it is lost on an existing role)').toBe(true);
    await up.closeRole(app, 'No');
    // TODO live (second user): a QA test user with this role signs in and opens Statutory Report > GST Report > GSTR-3B
    // from the menu (reachable). Blocked: second test user needed.
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
