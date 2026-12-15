// FE_UP_027: Menu hidden by role is still reachable by URL (rights not enforced by the API)   (P1, Permission; BLOCKED)
// Expected: Expected: refused. Code predicts page and data load - security finding for the product owner. (Same check as TC_CMAS_228.)
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('Menu hidden by role is reachable by URL → role QA_UP_027_<run> without Ledger Master → QA test user signs in → Ledger Master not in the menu → /partymaster/list typed → expected refused',
  { tag: ['@FE_UP_027', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_027_<run>)');
  app.meta({ id: 'FE_UP_027', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('027');
  try {
    await up.createRole(app, role, 'QA FE_UP_027', [['Dashboard', 'Net Sale', up.COL.View]]);
    // TODO live (second user): user signs in; Master menu has no Ledger Master; app.goto('/partymaster/list') ->
    // expected refused; record whether the list and data load (security finding).
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
