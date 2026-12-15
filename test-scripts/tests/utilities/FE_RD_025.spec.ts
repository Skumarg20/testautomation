// FE_RD_025: Export a custom report as a .mrg file   (P1, Functional)
// Expected: A .mrg file downloads (Reports/ExportCustomReportTemplate, FastReport template)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily (made when missing). Test data: file name QA_RD_SaleDaily_export.
// The file is kept in test-scripts/.auth/QA_RD_SaleDaily_export.mrg for FE_RD_026/028/029.
// TODO live: ids of the Save As window (SaveAsComponent) - see reportDesignerSteps.exportSelected.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Export a custom report → Sale → QA_RD_SaleDaily → Export → Save As QA_RD_SaleDaily_export → OK → ExportCustomReportTemplate → a .mrg file downloads',
  { tag: ['@FE_RD_025', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_025', createsData: false });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  await rd.selectReport(app, rd.SALE_REPORT);
  await app.watchRequests('ExportCustomReportTemplate');
  const name = await rd.exportSelected(app, 'QA_RD_SaleDaily_export');
  await app.assertRequests('ExportCustomReportTemplate >= 1');
  expect(name.toLowerCase(), 'a .mrg file').toMatch(/\.mrg$/);
  expect(name, 'named as typed').toContain('QA_RD_SaleDaily_export');
  expect(fs.statSync(rd.EXPORT_FILE).size, 'the file is not empty').toBeGreaterThan(0);
});
