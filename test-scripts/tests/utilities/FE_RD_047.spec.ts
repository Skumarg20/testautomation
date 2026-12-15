// FE_RD_047: Duplicate template name in the Sales Analysis designer is saved again   (P2, Edge)
// Expected: Second template with the same name is saved (duplicate name check is commented out) - possible defect
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SA_Party exists (made when missing with the FE_RD_003 columns).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_SA_Party';
const PICKER = '#drpSelectTemplate, select[formcontrolname="template"]';

async function saveAs(app: import('../../lib/app').App, name: string): Promise<void> {
  await rd.tickColumns(app, ['Party', 'Bill Amount', 'Qty']);
  await app.fill(rd.TEMPLATE_NAME, name, { note: `Template Name ${name}` });
  await app.click(rd.SAVE_TEMPLATE, { note: 'Save Template' });
  await app.sleep(5);
}

test('Duplicate Sales Analysis template name accepted → QA_RD_SA_Party exists → new template named QA_RD_SA_Party → Save Template → Template list holds QA_RD_SA_Party twice',
  { tag: ['@FE_RD_047', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_047', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openSalesAnalysisDesigner(app);
  if (!(await rd.selectTexts(page, PICKER).catch(() => [] as string[])).includes(NAME)) {
    await app.note(`Precondition: ${NAME} is missing - creating it`);
    await saveAs(app, NAME);
    await rd.openSalesAnalysisDesigner(app);
  }
  const before = (await rd.selectTexts(page, PICKER)).filter((t) => t === NAME).length;
  await app.watchRequests('Reports/Save');
  await saveAs(app, NAME);
  await app.assertRequests('Reports/Save >= 1');
  await rd.openSalesAnalysisDesigner(app);
  const after = (await rd.selectTexts(page, PICKER)).filter((t) => t === NAME).length;
  await app.screenshot('FE_RD_047');
  expect(after, 'a second template with the same name is saved').toBe(before + 1);
});
