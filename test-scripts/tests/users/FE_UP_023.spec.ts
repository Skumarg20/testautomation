// FE_UP_023: Common Rights 'Allow to Manage Party Credit Limits' = No blocks credit-limit editing for the user   (P2, Permission; BLOCKED)
// Expected: User cannot set a party credit limit (hidden or refused; KB does not say which); with Yes the user can.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Credit limit right No blocks the user → role QA_UP_023_<run> > Common Rights > Allow to Manage Party Credit Limits = No > Esc > Save > Update → QA test user signs in → Ledger of a QA party → credit limit cannot be set → Yes → can',
  { tag: ['@FE_UP_023', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_023_<run>)');
  app.meta({ id: 'FE_UP_023', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('023');
  try {
    await up.createRole(app, role, 'QA FE_UP_023', [['Master', 'Ledger Master', up.COL.Full]]);
    await up.setRights(app, role, [['Allow to Manage Party Credit Limits', 'No']], { update: true });
    // TODO live (second user): user signs in; Master > Ledger > a QA party > credit limit box hidden or refused.
    // TODO live (second user): set it to Yes (up.setRights), user signs in again: the credit limit can be set.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
