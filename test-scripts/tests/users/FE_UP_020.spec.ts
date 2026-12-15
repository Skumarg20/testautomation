// FE_UP_020: Role rights and Common Rights are in the session after login   (P2, Functional; read-only)
// Expected: localStorage RoleRight holds the RoleMenuData answer for the user's role (parent flags + RoleCommonrightsData).
//           This is the copy every screen reads, so saved powers reach a user only when RoleRight is rewritten (login).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_AUTH_026). Module: users (User Power)
// Company QA GST Billing General; signed in as the QA super admin; nothing is changed.
// TODO live: for the super admin RoleRight may be built from MenuMaster (every flag 1, role-management-flow.md 5.3).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test('RoleRight in the session → after login → Local Storage key RoleRight → menu rows with flags and RoleCommonrightsData inside',
  { tag: ['@FE_UP_020', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_020', createsData: false });
  await app.useCompany(up.COMPANY);
  await up.home(app);
  const rr = await up.roleRight(app);
  const text = JSON.stringify(rr ?? '');
  await app.note(`RoleRight: ${text.length} chars; starts ${text.slice(0, 200)}`);
  expect(rr, 'localStorage RoleRight is set').toBeTruthy();
  const data = up.parseRoleData(rr);
  expect(Object.keys(data.menus).length, 'RoleRight holds menu rows with their flags').toBeGreaterThan(0);
  expect(text, 'RoleRight holds RoleCommonrightsData').toContain('RoleCommonrightsData');
});
