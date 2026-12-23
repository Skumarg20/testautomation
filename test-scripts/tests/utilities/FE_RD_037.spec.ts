// FE_RD_037: Stock & Sales Analysis custom design saves column order with Closing Qty and valuation after Item Code   (P1, Functional)
// Expected: After Save the report shows the columns in the saved order; edit mode and preview show the same columns
//           (Reports/Save -> Customreports)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (stock items: existing data). Template QA_RD_StockCols (fixed name: FE_RD_039/041/042 use it);
// an older copy is deleted first so the name popup is asked (Create New).
// Screens: Stock Analysis (Beta) /report/Custom-reports-analysis/sm-itemstock -> result -> Custom Design
// (/report/ReportSummarystockTemplate); backend/knowledge/extra/inventory_more.yaml, code KB stock-analysis-beta.md#4.
// TODO live: column list markup / check boxes, Template select id, name popup ids, result grid header markup.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';


test('Stock Analysis custom design keeps the column order → Stock Analysis (Beta) → OK → Custom Design → Template Create New QA_RD_StockCols → tick Item Code, Closing Qty, Closing Qty Valuation and drag them after Product → Save (Reports/Save) → report columns in that order → reopen Custom Design: same columns',
  { tag: ['@FE_RD_037', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_037', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.deleteStockTemplate(app, rd.STOCK_TEMPLATE_NAME);

  // 1-2. Stock Analysis (Beta) -> OK -> Custom Design
  await rd.openStockAnalysis(app);
  await rd.openStockCustomDesign(app);
  // 3. Template = Create New (the name is asked on Save)
  await page.locator(rd.STOCK_TEMPLATE).first().selectOption('-1');
  await app.sleep(1.5);
  // 4. tick and order: Product, Item Code, Closing Qty, Closing Qty Valuation
  await rd.tickColumns(app, rd.STOCK_COLS);
  await rd.orderAfterProduct(app, rd.STOCK_COLS);
  // 5. Save -> name popup -> QA_RD_StockCols
  await app.watchRequests('Reports/Save');
  await app.click(rd.reportButton('Save'), { note: 'Save (saveTemplate)' });
  await app.sleep(2);
  await rd.nameTemplate(app, rd.STOCK_TEMPLATE_NAME);
  await app.sleep(4);
  await app.assertRequests('Reports/Save >= 1');
  // the report shows the columns in the saved order
  const shown = await rd.reportHeaders(page);
  await app.note(`Report columns after Save: ${shown.join(' | ')}`);
  expect(rd.orderOf(shown, ['Product', ...rd.STOCK_COLS]), 'report columns in the saved order').toEqual(['Product', ...rd.STOCK_COLS]);

  // 6. Custom Design again, select QA_RD_StockCols: edit mode shows the same columns
  await rd.openStockCustomDesign(app);
  await page.locator(rd.STOCK_TEMPLATE).first().selectOption({ label: rd.STOCK_TEMPLATE_NAME });
  await app.sleep(2);
  const edit = await rd.tickedInOrder(page);
  await app.screenshot('FE_RD_037');
  expect(rd.orderOf(edit, ['Product', ...rd.STOCK_COLS]), 'edit mode shows the same columns in order').toEqual(['Product', ...rd.STOCK_COLS]);
});
