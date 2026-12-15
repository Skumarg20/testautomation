// FE_RD_008: A role without Report Designer rights cannot open /setup/Customtemplate   (P2, Permission)
// Expected: Report Designer is not offered in the menu; direct URL shows 'Oops! You are not authorized.'
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// BLOCKED: needs a second QA user QA_RD_NoDesign whose role has Utilities & Tools > Report Designer unticked.
// Note (sheet): no route guard was found for /setup/Customtemplate - the URL may open; that is a gap to report.
// TODO live: the restricted user's login (env MB_RESTRICTED_USER / MB_RESTRICTED_PASSWORD is a suggestion, not wired).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Role without Report Designer right → sign in as QA_RD_NoDesign → Utilities & Tools: no Report Designer → /setup/Customtemplate by URL → Oops! You are not authorized.',
  { tag: ['@FE_RD_008', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (QA_RD_NoDesign, role without Report Designer)');
  app.meta({ id: 'FE_RD_008', createsData: false });
  await app.relogin();                           // TODO live: sign in as QA_RD_NoDesign instead of the shared login
  await rd.enterCompany(app);
  await app.goto('/mb/utillity-menu');
  await app.sleep(3);
  await app.assertNoText('Report Designer');
  await app.goto(rd.ROUTE);
  await app.sleep(3);
  await app.assertText('Oops! You are not authorized.');
  expect(await app.page.locator(rd.REPORT_TYPE).count(), 'Report Designer page not shown').toBe(0);
});
