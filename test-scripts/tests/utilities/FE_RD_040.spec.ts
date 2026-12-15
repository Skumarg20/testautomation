// FE_RD_040: Delete a saved Stock Analysis template   (P2, Functional)
// Expected: QA_RD_StockDel is soft-deleted (Reports/Delete, Custom) and Default is selected; Delete Template is offered
//           for saved templates only
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Preconditions QA_RD_StockDel and Default exist (QA_RD_StockDel made when missing).
// Sheet: 'Delete Template is offered for saved templates only' - Default counts as offered only when it is a saved one;
// TODO live: whether the built-in Default (linkid 0) hides the button (asserted: hidden when Default is not saved).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_StockDel';

test('Delete a Stock Analysis template → Custom Design → Template QA_RD_StockDel → Delete Template → Yes → Reports/Delete → Default selected, QA_RD_StockDel gone → Delete Template offered only for saved templates',
  { tag: ['@FE_RD_040', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_040', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.ensureStockTemplate(app, NAME, ['Item Code']);
  await rd.openStockAnalysis(app);
  await rd.openStockCustomDesign(app);
  const tpl = page.locator(rd.STOCK_TEMPLATE).first();

  // 1-2. select, Delete Template, confirm
  await tpl.selectOption({ label: NAME });
  await app.sleep(2);
  await app.assertVisible(rd.STOCK_DELETE, { note: 'Delete Template offered for a saved template' });
  await app.watchRequests('Reports/Delete');
  await app.click(rd.STOCK_DELETE, { note: 'Delete Template' });
  await app.sleep(1.5);
  await app.click('#btnYes', { insideModal: true, note: 'Confirm' });
  await app.sleep(3);
  await app.assertRequests('Reports/Delete >= 1');
  expect(await rd.shown(page, rd.STOCK_TEMPLATE), 'Default is selected').toMatch(/^default$/i);
  expect(await rd.selectTexts(page, rd.STOCK_TEMPLATE), 'QA_RD_StockDel is gone').not.toContain(NAME);

  // 3. Template = Default: Delete Template only when Default is a saved template
  await tpl.selectOption({ label: 'Default' });
  await app.sleep(2);
  const savedDefault = Number(await tpl.inputValue()) > 0;
  await app.screenshot('FE_RD_040');
  expect(await page.locator(rd.STOCK_DELETE).isVisible().catch(() => false), 'Delete Template is offered for saved templates only').toBe(savedDefault);
});
