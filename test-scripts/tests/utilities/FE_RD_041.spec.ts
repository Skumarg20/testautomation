// FE_RD_041: Saved template is offered on the analysis filter by Report Type   (P2, Integration)
// Expected: Item Wise lists QA_RD_StockCols (Reporttype 1); Batch Wise reloads the list with batch templates (Reporttype 18)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition: item-wise template QA_RD_StockCols (made when missing).
// Screen /report/Custom-reports-analysis (Stock & Sales Analysis filter; Template id 'template', Report Type 0 Item / 1 Batch).
// TODO live: the Report Type control (select or radio) and the request body check (Reporttype in the POST data).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const TEMPLATE = '#template, select[formcontrolname="template"]';

test('Template list follows the Report Type → Inventory Report > Stock & Sales Analysis → Report Type Item Wise: Template lists QA_RD_StockCols (Reporttype 1) → Batch Wise: list reloaded with batch templates (Reporttype 18)',
  { tag: ['@FE_RD_041', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_041', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.ensureStockTemplate(app, rd.STOCK_TEMPLATE_NAME);

  const bodies: string[] = [];
  page.on('request', (r) => { if (/GetInvoiceCustomReportTemplateList/i.test(r.url())) bodies.push(r.postData() ?? ''); });
  await rd.toDashboard(app);
  await app.goto('/report/Custom-reports-analysis');
  await app.sleep(4);
  // 2. Item Wise
  await app.select('xpath=//*[normalize-space(text())="Report Type"]/following::select[1]', 'Item Wise', { optional: true, note: 'Report Type = Item Wise' });
  await app.clickText('Item Wise', { optional: true });
  await app.sleep(3);
  const item = await rd.selectTexts(page, TEMPLATE);
  await app.note(`Item Wise templates: ${item.join(', ')}`);
  expect(item, 'Item Wise lists QA_RD_StockCols').toContain(rd.STOCK_TEMPLATE_NAME);
  expect(bodies.some((b) => /"Reporttype"\s*:\s*1\b/i.test(b)), 'list asked with Reporttype 1').toBe(true);
  // 3. Batch Wise
  bodies.length = 0;
  await app.select('xpath=//*[normalize-space(text())="Report Type"]/following::select[1]', 'Batch Wise', { optional: true, note: 'Report Type = Batch Wise' });
  await app.clickText('Batch Wise', { optional: true });
  await app.sleep(3);
  const batch = await rd.selectTexts(page, TEMPLATE);
  await app.note(`Batch Wise templates: ${batch.join(', ')}`);
  await app.screenshot('FE_RD_041');
  expect(bodies.some((b) => /"Reporttype"\s*:\s*18\b/i.test(b)), 'list reloaded with Reporttype 18').toBe(true);
  expect(batch, 'the item-wise template is not a batch template').not.toContain(rd.STOCK_TEMPLATE_NAME);
});
