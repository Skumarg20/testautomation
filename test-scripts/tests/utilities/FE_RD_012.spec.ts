// FE_RD_012: Changing Report Type clears the selected report and lists only that type's reports   (P2, Functional)
// Expected: Report selection is cleared; list holds Purchase reports (QA_RD_PurDaily) and Create New, not QA_RD_SaleDaily
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Preconditions QA_RD_SaleDaily (Sale) and QA_RD_PurDaily (Purchase) - made when missing.
// TODO live: the Purchase report type caption and the Purchase data-tree field names.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Report Type change clears the report → Sale → QA_RD_SaleDaily → Report Type Purchase → Report cleared → list: QA_RD_PurDaily and Create New, not QA_RD_SaleDaily',
  { tag: ['@FE_RD_012', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_012', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Purchase', 'QA_RD_PurDaily', ['Bill No', 'Bill Date', 'Party Name', 'Bill Amount']);
  await rd.reopen(app, 'Sale');
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  // 1. Sale; QA_RD_SaleDaily
  await rd.openReport(app, rd.SALE_REPORT);
  expect(await rd.shown(page, rd.REPORT)).toBe(rd.SALE_REPORT);
  // 2. Report Type = Purchase
  await rd.chooseType(app, 'Purchase');
  // 3. the Report list
  const sel = await rd.shown(page, rd.REPORT);
  await app.note(`Report after the type change: "${sel}"`);
  expect(sel === '' || /select/i.test(sel), 'the Report selection is cleared').toBe(true);
  const names = await rd.reportNames(page);
  await app.screenshot('FE_RD_012');
  expect(names, 'Purchase reports are listed').toContain('QA_RD_PurDaily');
  expect(names.some((n) => /create new/i.test(n)), 'Create New is offered').toBe(true);
  expect(names, 'the Sale report is not listed').not.toContain(rd.SALE_REPORT);
});
