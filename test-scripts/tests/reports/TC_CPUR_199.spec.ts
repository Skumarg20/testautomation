// TC_CPUR_199: Current Stock Status report for selected company with date range, filter and configuration
// Source YAML: test-cases/trades/common_purchase_stock.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: SUPPORTING
// Tags: trade:all, reports, stock
// Preconditions:
//   - Manual steps: Report -> Inventory Report -> Current Stock Status -> tick company (All) -> Ok -> Date -> range -> Filter -> Configuration
//   - KB: careportal:308774#0
// Expected:
//   - Report shows each item's stock for the company and range; Filter narrows the rows; Configuration changes the columns
// Sources:
//   - careportal:308774#0
//   - test-scripts/tests/purchase/TC_CPUR_116.spec.ts (mentions Current Stock Status)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Current Stock Status report → Report > Inventory Report > Current Stock Status → tick company (All) → Ok → Date range → Filter → Configuration → items with stock; Filter narrows; Configuration changes the columns', { tag: ['@TC_CPUR_199', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'The Current Stock Status company tick list, Filter and Configuration windows have not been recorded and the case gives no figures to check.');
  app.meta({ id: 'TC_CPUR_199', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Inventory Report');
  await app.clickText('Current Stock Status');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
