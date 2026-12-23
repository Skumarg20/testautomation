// FE_UP_028: Shortcut to a screen without Add right shows 'Permission Denied.'   (P2, Permission; BLOCKED)
// Expected: 'Permission Denied.' and the bill does not open.
// Blocked (sheet "Verified in App"): second test user needed - the test is skipped until it exists. The super-admin steps are written; the
// steps of the other user are TODO live blocks.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power". Module: users (User Power). Company QA GST Billing General;
// only QA_UP_ roles made by the test are changed, and deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("No Add right: shortcut refused → role QA_UP_028_<run>: Sale > Bill View only → QA test user signs in → Alt+N (new Sale Bill) → 'Permission Denied.', no bill",
  { tag: ['@FE_UP_028', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA test user with role QA_UP_028_<run>)');
  app.meta({ id: 'FE_UP_028', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('028');
  try {
    await up.createRole(app, role, 'QA FE_UP_028', [['Sale', 'Bill', up.COL.View]]);
    // TODO live (second user): user signs in; app.press('Alt+n'); app.waitText('Permission Denied.'); no 'Select Party'.
    expect(false, 'second-user steps not written yet').toBe(true);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
