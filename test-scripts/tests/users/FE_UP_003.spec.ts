// FE_UP_003: Tick Full on one row (Master > Ledger Master), Update, reopen: all row flags saved as ticked   (P2, Functional)
// Expected: before Update Create/Edit/Delete/Export (and View where shown) ticked with Full; after reopen the same ticks;
//           other Master rows unchanged.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_003). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_003_<run> made by the test (Dashboard > Net Sale View only, so Ledger
// Master starts all unticked) and deleted at the end. Steps: lib/userPowerSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Full on Ledger Master is saved → role QA_UP_003_<run> → Edit → Master > Ledger Master Full → Create/Edit/Delete/Export ticked → F10 Update → reopen → same ticks, other Master rows unchanged',
  { tag: ['@FE_UP_003', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_003', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('003');
  try {
    await up.createRole(app, role, 'QA FE_UP_003', [['Dashboard', 'Net Sale', up.COL.View]]);

    // 1-3. Edit > Master > Ledger Master Full: every box of the row ticked
    const before = await up.editRole(app, role);
    await up.showMenu(app, 'Master');
    const start = await up.rowFlags(app, 'Ledger Master');
    expect(Object.values(start).some(Boolean), 'precondition: Ledger Master all unticked').toBe(false);
    await up.setFlag(app, 'Ledger Master', up.COL.Full, true);
    const now = await up.rowFlags(app, 'Ledger Master');
    for (const f of [up.COL.Create, up.COL.Edit, up.COL.Delete, up.COL.Export, up.COL.View] as up.Flag[]) {
      if (f in now) expect(now[f], `${f} ticked with Full`).toBe(true);
    }

    // 4-5. Update, reopen
    await up.saveRole(app);
    await up.openRoles(app);
    const after = await up.editRole(app, role);
    expect(await up.flagsOf(app, 'Master', 'Ledger Master'), 'same ticks after reopen').toEqual(now);
    expect(before && after, 'RoleMenuData read before and after').toBeTruthy();
    const lm = up.menuRow(before!, 'Ledger Master')!;
    const changed = up.touched(up.diffRoleData(before!, after!)).menus;
    await app.note(`rows changed: ${changed.join(', ')}`);
    const otherMaster = changed.filter((k) => k !== `${lm.text}#${lm.id}` && before!.menus[k]?.parent === lm.parent);
    expect(otherMaster, 'other Master rows unchanged').toEqual([]);
    await app.screenshot('FE_UP_003');
    await up.closeRole(app, 'No');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
