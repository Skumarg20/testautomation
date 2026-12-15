// FE_RD_016: Report created by one user is (or is not) listed for another user of the same company   (P2, Integration)
// Expected: Record whether B sees QA_RD_SaleDaily: the list request also sends Userlinkid, and the sources do not say
//           whether the SQL filters by user (investigation case: the lead decides the rule)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// BLOCKED: second test user (user B with Report Designer rights) needed. Company QA GST Chemist.
import { test } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Custom report seen by another user → user A saved QA_RD_SaleDaily → sign in as user B → Report Designer → Report Type Sale → Report list → record whether QA_RD_SaleDaily is listed',
  { tag: ['@FE_RD_016', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed');
  app.meta({ id: 'FE_RD_016', createsData: true });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);          // user A
  await app.relogin();                                         // TODO live: sign in as user B
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  const listed = (await rd.reportNames(app.page)).includes(rd.SALE_REPORT);
  await app.note(`User B ${listed ? 'SEES' : 'does NOT see'} ${rd.SALE_REPORT} (rule to be decided by the lead)`);
  await app.screenshot('FE_RD_016');
});
