// FE_RD_046: Template name of only spaces passes the name check   (P3, Edge)
// Expected: Save is not blocked (validateBeforeSave only tests that the string is non-empty); a template with a
//           blank-looking name is created (possible defect: hard to select or delete later)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Sales Analysis template designer. The blank-named template cannot be told apart by name, so
// it is left in place (noted in the step log) - TODO live: remove it by hand if the lead wants.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const PICKER = '#drpSelectTemplate, select[formcontrolname="template"]';

test('Blank-looking template name is accepted → Sales Analysis designer → Template Name = three spaces → Save Template → not blocked (Reports/Save) → Template list has one more, blank-looking entry',
  { tag: ['@FE_RD_046', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_046', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openSalesAnalysisDesigner(app);
  const before = await rd.selectTexts(page, PICKER).catch(() => [] as string[]);
  await app.fill(rd.TEMPLATE_NAME, '   ', { note: 'Template Name = three spaces' });
  await app.watchRequests('Reports/Save');
  const t0 = await rd.now(app);
  await app.click(rd.SAVE_TEMPLATE, { note: 'Save Template' });
  await app.sleep(4);
  const msg = await rd.messagesSince(app, t0);
  await app.note(`Answer: "${msg}"`);
  expect(msg.toLowerCase(), 'not blocked by the name check').not.toContain('template name required');
  await app.assertRequests('Reports/Save >= 1');
  await rd.openSalesAnalysisDesigner(app);
  const after = await rd.selectTexts(page, PICKER).catch(() => [] as string[]);
  await app.screenshot('FE_RD_046');
  expect(after.filter((t) => t === '').length, 'a blank-looking template is created').toBe(before.filter((t) => t === '').length + 1);
});
