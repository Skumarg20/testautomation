// FE_IT_059: Role without the 'Invoice Template' right cannot open Invoice Template   (P2, Permission)
// Expected: Invoice Template is not available to the user; with the right ticked it is.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Blocked: second test user needed).
// Module: utilities (Invoice Template). Preconditions: supervisor login; role QA_Role_NoTpl with Utilities & Tools > Invoice
// Template unticked, assigned to a second user. Note: the direct route may still open (no guard found in code).
// BLOCKED: no second MargBooks test user exists. The body is written for the second user's session (MB_USER2_* - TODO live).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Invoice Template right → second user with role QA_Role_NoTpl signs in → Utilities & Tools: no Invoice Template → /print-template refused → right ticked → Invoice Template opens',
  { tag: ['@FE_IT_059', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (role QA_Role_NoTpl assigned to a second user)');
  app.meta({ id: 'FE_IT_059', createsData: false });
  const page = app.page;
  // 1. Sign in as the second user (TODO live: sign-in of MB_USER2 in this context)
  await app.relogin();
  await id.enterCompany(app, tpl.COMPANY);
  // 2. Utilities & Tools
  await app.openScreen('utilities');
  await app.sleep(3);
  expect(await page.getByText('Invoice Template', { exact: true }).isVisible().catch(() => false), 'Invoice Template is not in Utilities & Tools').toBe(false);
  // 3. The /print-template route
  await app.goto('/print-template');
  await app.sleep(4);
  expect(await page.getByText('Template Customize').isVisible().catch(() => false), 'Invoice Template does not open by URL').toBe(false);
  // 4. With the right ticked (role changed by the supervisor - TODO live) it opens
  await tpl.openTemplates(app, 'Sale Bill');
});
