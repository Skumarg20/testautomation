// FE_RD_022: Cancel on the delete confirmation keeps the report   (P2, Negative)
// Expected: No request is sent; QA_RD_SaleDaily stays in the list
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily (made when missing). No / Cancel = #btnNo of the confirmation.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Cancel keeps the report → Sale → QA_RD_SaleDaily → Delete → No → no Reports/Delete request → QA_RD_SaleDaily still listed',
  { tag: ['@FE_RD_022', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_022', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  await rd.selectReport(app, rd.SALE_REPORT);
  await app.watchRequests('Reports/Delete');
  await rd.deleteSelected(app, 'No');
  await app.assertRequests('Reports/Delete == 0');
  await rd.reopen(app, 'Sale');
  expect(await rd.reportNames(page), 'QA_RD_SaleDaily stays').toContain(rd.SALE_REPORT);
});
