// FE_UP_057: Common Rights changed from one user's Change Power page change the whole role for every user of that role   (P1, Integration; BLOCKED)
// Expected: Expected (as the page is per user): only U1 affected. Code predicts: the role's string is updated, so U2 (and every user of the role) gets the change.
// Blocked (sheet "Verified in App"): second test user needed (two QA test users U1, U2 with the same role) - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Change Power Common Rights affect only that user → U1, U2 with QA_UP_057_<run> → U1 Change Power > Common Rights > Bill Party Name change allowed changed > Esc > Save → close without Save → Roles > QA_UP_057_<run> > Common Rights unchanged → U2 cannot change a bill's party",
  { tag: ['@FE_UP_057', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (two QA test users U1 and U2 holding QA_UP_057_<run>)');
  app.meta({ id: 'FE_UP_057', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('057');
  const RIGHT = 'Bill Party Name change allowed';
  try {
    await up.createRole(app, role, 'QA FE_UP_057', [['Sale', 'Bill', up.COL.Full]]);
    const before = await up.readRights(app, role, [RIGHT]);
    // TODO live (second user): User tab > U1 > Change Power > Common Rights > change RIGHT > Esc > Save; close without Save.
    const after = await up.readRights(app, role, [RIGHT]);
    expect(after.values[RIGHT], "the role's own Common Right is unchanged (code predicts it changed)").toBe(before.values[RIGHT]);
    // TODO live (second user): U2 signs in and tries to change the party of a saved QA bill: behaves as before.
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
