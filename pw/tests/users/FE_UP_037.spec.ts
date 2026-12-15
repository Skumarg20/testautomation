// FE_UP_037: View cannot be saved off while Edit/Delete/Print is on   (P3, Edge; Conflict)
// Expected: warning 'Please remove the Edit permission first, then the View permission'; after reopen View is on (Edit kept).
// Conflict (sheet, RL-17): the warning does not stop the untick; what is saved depends on a re-render before Update - the
// saved state is recorded in the step log.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_037_<run> with Sale > Bill Edit + View, made by the test and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('View stays while Edit is on → role QA_UP_037_<run>: Sale > Bill Edit + View → Edit → untick View → warning Please remove the Edit permission first, then the View permission → Update → reopen → View on, Edit on',
  { tag: ['@FE_UP_037', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_037', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('037');
  try {
    await up.createRole(app, role, 'QA FE_UP_037', [['Sale', 'Bill', up.COL.Edit], ['Sale', 'Bill', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.showMenu(app, 'Sale');
    await up.clickFlag(app, 'Bill', up.COL.View);
    await app.waitText(up.MSG.viewFirst);
    await app.screenshot('FE_UP_037_warning');
    await app.note(`Sale > Bill on screen after the warning: ${JSON.stringify(await up.rowFlags(app, 'Bill'))}`);
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'OK on the warning' });
    await up.saveRole(app);

    await up.openRoles(app);
    await up.editRole(app, role);
    const bill = await up.flagsOf(app, 'Sale', 'Bill');
    await app.note(`saved state: ${JSON.stringify(bill)}`);
    expect(bill.IsView, 'View on after reopen').toBe(true);
    expect(bill.IsEdit, 'Edit kept').toBe(true);
    await up.closeRole(app, 'No');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
