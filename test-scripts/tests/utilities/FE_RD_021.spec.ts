// FE_RD_021: Delete a custom report after confirmation   (P1, Functional)
// Expected: Reports/Delete soft-deletes the row (isdelete = 1, invoicetypestemplate 'Custom'); QA_RD_DelMe is no longer listed
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_DelMe under Sale (made by the set-up when missing).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_DelMe';

test('Delete a custom report → Sale → QA_RD_DelMe → Delete → Are you sure you want to delete ? → Yes → Reports/Delete (Custom) → reopen: QA_RD_DelMe not listed',
  { tag: ['@FE_RD_021', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_021', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', NAME, ['Bill No']);

  await rd.selectReport(app, NAME);
  await app.watchRequests('Reports/Delete');
  const said = await rd.deleteSelected(app, 'Yes');
  await app.note(`Delete answer: "${said}"`);
  await app.assertRequests('Reports/Delete >= 1');
  await rd.reopen(app, 'Sale');
  await app.screenshot('FE_RD_021');
  expect(await rd.reportNames(page), 'QA_RD_DelMe is no longer listed').not.toContain(NAME);
});
