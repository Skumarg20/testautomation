// FE_RD_045: Template designers refuse Save without a template name   (P2, Negative)
// Expected: 'Template name required' is shown and nothing is saved
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Checked on the Sales Analysis template designer (/report/templatesalesAnalysis) and the
// Day Book editor; the Stock template wizard asks a name in a popup (FE_RD_039) and is not part of this check.
// TODO live: the way into the Day Book editor (button caption) and both Save buttons.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

async function saveEmpty(app: import('../../lib/app').App, where: string): Promise<void> {
  await app.fill(rd.TEMPLATE_NAME, '', { note: 'Template Name empty' });
  await app.watchRequests('Reports/Save');
  const t0 = await rd.now(app);
  await app.click(rd.SAVE_TEMPLATE, { note: `Save / Save Template (${where})` });
  await app.sleep(2);
  const msg = await rd.messagesSince(app, t0);
  await app.note(`${where}: "${msg}"`);
  await app.screenshot(`FE_RD_045_${where}`);
  expect(msg.toLowerCase(), `${where}: 'Template name required'`).toContain('template name required');
  await app.assertRequests('Reports/Save == 0');
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'OK on the alert' });
}

test('Template designers need a name → Sales Analysis designer: Template Name empty → Save Template → Template name required, nothing saved → Day Book editor: empty name → Save → Template name required, nothing saved',
  { tag: ['@FE_RD_045', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_045', createsData: false });
  await rd.enterCompany(app);
  await rd.openSalesAnalysisDesigner(app);
  await saveEmpty(app, 'sales_analysis');

  await rd.toDashboard(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(3);
  await app.click(rd.reportButton('Custom Design'), { note: 'Open the template editor' });   // TODO live
  await app.page.waitForURL(/templatedaybook/i, { timeout: 30000 });
  await app.sleep(3);
  await saveEmpty(app, 'day_book');
});
