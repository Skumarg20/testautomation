// FE_UP_055: Change Power on a user creates a new role and resets that user's Common Rights to Operator defaults   (P1, Integration; BLOCKED)
// Expected: Expected: the user keeps every previous power and gains only the ticked one. Code predicts (RL-11): user moved to new role QA_UP_CP_<run> whose Common Rights are Operator defaults (Debtors / Yes lost).
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it is unblocked.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Change Power keeps the user powers → QA test user with QA_UP_055_<run> (Display Balance of Debtors, Bill Party Name change allowed Yes) → Change Power → one tick → Save → role name QA_UP_CP_<run> → OK → new role Common Rights equal the old ones',
  { tag: ['@FE_UP_055', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a QA test user whose Change Power may be used)');
  app.meta({ id: 'FE_UP_055', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('055');
  const cp = up.roleName('CP');
  try {
    await up.createRole(app, role, 'QA FE_UP_055', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.setRights(app, role, [['Display Balance of', 'Debtors'], ['Bill Party Name change allowed', 'Yes']]);
    // TODO live (second user): the QA test user holds QA_UP_055_<run>; User tab > that user > Change Power; tick one menu
    // box; Save; type QA_UP_CP_<run> in the role popup; OK.
    const { values } = await up.readRights(app, cp, ['Display Balance of', 'Bill Party Name change allowed']);
    expect(values['Display Balance of'], 'Display Balance of kept (RL-11 predicts reset)').toBe('Debtors');
    expect(values['Bill Party Name change allowed'], 'Bill Party Name change allowed kept').toBe('Yes');
    // TODO live (second user): User tab: the user's role (now QA_UP_CP_<run>?); restore it to QA_UP_055_<run>.
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [cp, role]); });
  }
});
