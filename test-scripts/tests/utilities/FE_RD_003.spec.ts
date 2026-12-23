// FE_RD_003: Sales Analysis custom template is saved with its columns and offered in the Template list   (P2, Functional; was TC_CACC_035)
// Expected: Save posts Reports/Save (TemplateSaveModel, DesignType DynamicColumnReport) and returns to the report;
//           QA_RD_SA_Party is offered in the Template list and shows exactly the chosen columns
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition 'no template named QA_RD_SA_Party yet': a run-unique name QA_RD_SA_Party_<ddHHmmss> is used.
// Designer /report/templatesalesAnalysis (ReportSummarySalesAnalysisTemplate; backend/knowledge/extra/inventory_more.yaml).
// TODO live: the column list / grid markup, the Template list of Sale Analysis (#template) - never recorded.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const COLUMNS = ['Party', 'Bill Amount', 'Qty'];

test('Sales Analysis template saved with its columns → Sale Analysis template designer → drag Party, Bill Amount, Qty → Template Name QA_RD_SA_Party → Save Template → Reports/Save → back to the report → Template list offers QA_RD_SA_Party with exactly those columns',
  { tag: ['@FE_RD_003', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_003', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  const name = rd.freshName('QA_RD_SA_Party');

  // 1. Report > Sale Analysis -> template designer
  await rd.openSalesAnalysisDesigner(app);
  // 2. Party, Bill Amount and Qty into the template grid (ticked = shown)
  for (const c of COLUMNS) {
    const tick = page.locator(rd.columnTick(c));
    if (!(await tick.isChecked().catch(() => false))) await app.click(rd.columnTick(c), { note: `Column ${c}` });
  }
  // 3-4. Template Name, Save Template
  await app.fill(rd.TEMPLATE_NAME, name, { note: `Template Name ${name}` });
  await app.watchRequests('Reports/Save');
  await app.click(rd.SAVE_TEMPLATE, { note: 'Save Template' });
  await app.sleep(5);
  await app.assertRequests('Reports/Save >= 1');
  expect(page.url(), 'Save returns to the report').not.toMatch(/templatesalesAnalysis/i);

  // 5. Re-open Sale Analysis; Template list
  await app.goto('/report/sale-analysis');
  await app.sleep(4);
  expect(await rd.selectTexts(page, '#template, select[formcontrolname="template"]'), 'Template list offers the new template').toContain(name);
  // the template shows exactly the chosen columns: open it in the designer again
  await rd.openSalesAnalysisDesigner(app);
  await app.select('#drpSelectTemplate, select[formcontrolname="template"]', name, { note: `Template ${name}` });   // TODO live
  await app.sleep(3);
  const ticked: string[] = [];
  for (const c of await rd.designerColumns(page)) if (await page.locator(rd.columnTick(c)).isChecked().catch(() => false)) ticked.push(c);
  await app.screenshot('FE_RD_003');
  expect(ticked.sort(), 'exactly the chosen columns').toEqual([...COLUMNS].sort());
});
