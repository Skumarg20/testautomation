// FE_RD_015: Company isolation: a custom report made in one company is not listed in another   (P1, Edge)
// Expected: QA_RD_SaleDaily is not listed in QA Grocery (list request uses the selected company's Complinkid)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Precondition QA_RD_SaleDaily saved in QA GST Chemist (made when missing). Second company QA Grocery (QA test company).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Custom reports stay in their company → QA_RD_SaleDaily saved in QA GST Chemist → switch to QA Grocery → Report Designer → Report Type Sale → QA_RD_SaleDaily not listed',
  { tag: ['@FE_RD_015', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_015', createsData: true });
  const page = app.page;
  await rd.enterCompany(app, rd.COMPANY);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  // 1. QA Grocery; 2. Report Designer, Sale; 3. the Report list
  await rd.enterCompany(app, rd.OTHER_COMPANY);
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  const names = await rd.reportNames(page);
  await app.note(`QA Grocery Sale reports: ${names.join(', ')}`);
  await app.screenshot('FE_RD_015');
  expect(names, 'QA_RD_SaleDaily is not listed in QA Grocery').not.toContain(rd.SALE_REPORT);
});
