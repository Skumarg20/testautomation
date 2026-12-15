// FE_RD_038: Product stays the first column in Stock Analysis custom design   (P2, Edge)
// Expected: Product cannot move and nothing can be placed before it
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Custom Design open on QA_RD_StockCols (FE_RD_037; made when missing).
// Code: keepFixedFieldFirst, fixedFirstField = 'Description' (stock-analysis-beta.md#4). TODO live: drag-drop markup.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Product stays first → Stock Analysis (Beta) Custom Design → drag Product after Item Code → drop Item Code before Product → Save → Product is still the first column',
  { tag: ['@FE_RD_038', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_038', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.ensureStockTemplate(app, rd.STOCK_TEMPLATE_NAME);
  await rd.openStockAnalysis(app);
  await rd.openStockCustomDesign(app);
  await page.locator(rd.STOCK_TEMPLATE).first().selectOption({ label: rd.STOCK_TEMPLATE_NAME });
  await app.sleep(2);

  // 1. try to move Product
  await rd.dragColumn(app, 'Product', 'Item Code');
  expect((await rd.designerColumns(page))[0], 'Product cannot move').toBe('Product');
  // 2. try to drop Item Code before Product
  await rd.dragColumn(app, 'Item Code', 'Product');
  expect((await rd.designerColumns(page))[0], 'nothing can be placed before Product').toBe('Product');
  // 3. Save -> the report still starts with Product
  await app.click(rd.reportButton('Save'), { note: 'Save' });
  await app.sleep(4);
  const heads = (await rd.reportHeaders(page)).filter((h) => !/^s\.?\s*n/i.test(h));
  await app.screenshot('FE_RD_038');
  expect(heads[0], 'Product is the first column after Save').toBe('Product');
});
