// FE_RD_027: Import rejects a file that is not .mrg   (P2, Negative)
// Expected: Warning 'Invalid file format. Only .mrg format supported!'; nothing is imported
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Test data QA_RD_layout.xlsx (a small scratch file made by the test).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Import refuses a non-.mrg file → Report Type Sale → Import QA_RD_layout.xlsx → Invalid file format. Only .mrg format supported! → no ImportCustomReportTemplate, list unchanged',
  { tag: ['@FE_RD_027', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_027', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  const before = await rd.reportNames(page);
  const file = rd.scratchFile(app, 'QA_RD_layout.xlsx', 'not a report layout');
  await app.watchRequests('ImportCustomReportTemplate');
  const msg = await rd.importFile(app, file);
  await app.note(`Import answer: "${msg}"`);
  await app.screenshot('FE_RD_027');
  expect(msg).toContain('Invalid file format. Only .mrg format supported!');
  await app.assertRequests('ImportCustomReportTemplate == 0');
  await rd.reopen(app, 'Sale');
  expect(await rd.reportNames(page), 'nothing is imported').toEqual(before);
});
