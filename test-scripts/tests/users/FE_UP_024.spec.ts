// FE_UP_024: Common Rights 'Pass Voucher On Entry' = Yes is applied to vouchers of that user after re-login   (P3, Permission; BLOCKED)
// Expected: The power is read at login (User Power 32) and vouchers of that user are passed on entry; exact UI effect not described in KB.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Pass Voucher On Entry applies after re-login → role QA_UP_024_<run> > Common Rights > Pass Voucher on entry = Yes > Esc > Save → QA test user signs in again → receipt voucher → passed on entry',
  { tag: ['@FE_UP_024', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_024_<run>)');
  app.meta({ id: 'FE_UP_024', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('024');
  try {
    // TODO live: the side-menu / row names of the receipt right ('Accounting Trans.' > 'Receipt' from voucher-flow.md 4.4)
    await up.createRole(app, role, 'QA FE_UP_024', [['Accounting Trans.', 'Receipt', up.COL.Full]]);
    await up.setRights(app, role, [['Pass Voucher on entry', 'Yes']]);
    // TODO live (second user): user signs in again (UP 32 read at login, homelayout.component.ts:2754) and saves a receipt;
    // record how 'passed on entry' shows (no KB description).
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
