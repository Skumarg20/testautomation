// FE_UP_019: A user without the User Access & Privileges right cannot open the role screen (menu or direct URL)   (P1, Permission; BLOCKED)
// Expected: menu hidden and direct URL refused. Code predicts: menu hidden, but the URL opens and RoleSave is accepted (no server check) - report as security finding.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('No User Access right: no role screen → role QA_UP_019_<run> without User Access & Priveledges → QA test user signs in → Settings has no User Access & Privileges → /mstr/usermaster typed → refused (if it opens: Roles > Edit > one tick > Update is a security finding)',
  { tag: ['@FE_UP_019', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (a QA test user holding a role without User Access & Priveledges, menu linkid 162184169)');
  app.meta({ id: 'FE_UP_019', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('019');
  try {
    await up.createRole(app, role, 'QA FE_UP_019', [['Dashboard', 'Net Sale', up.COL.View]]);
    // TODO live (second user): assign the role to the QA test user; that user signs in.
    // TODO live (second user): Dashboard Settings icon: 'User Access & Privileges' not offered.
    // TODO live (second user): app.goto('/mstr/usermaster') -> expected refused ('Oops! You are not authorized.' # unverified).
    // TODO live (second user): if it opens: Roles > Edit QA_UP_019_<run> > one tick > Update -> record RoleSave answer.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
