// TC_GARM_121: Item stock in Stock Summary equals the sum of its variant stock (MBC-17414, MB-38651)
// Source YAML: test-cases/trades/trade_garment.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:garment, reports, stock, regression
// Preconditions:
//   - Data: QA_Shirt after purchase, sale, sale return, purchase return and stock transfer
//   - Manual steps: compare Stock Summary (item) with Stock Summary Parameter wise (sum of variants) and item search stock
//   - KB: jira:MBC-17414 / MBC-18185 (item stock 0 but parameter view 1 - To Do); support:MB-38651 (parameter stock wrong with Multi group + category); jira:MBC-4084 (stock mismatch in parameter setup); support:MB-30719
// Expected:
//   - All three numbers are equal
// Sources:
//   - careportal:307767#1; menu 142659309 'Stock Summary Parameter wise' report/stock-parameter
//   - code KB doc inventory-a-stock-reorder-barcode.md 4.3 (StockSummaryParameter)
//   - test-scripts/tests/sales/TC_GARM_071.spec.ts (QA_Shirt variants)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Item stock in Stock Summary equals the sum of its variant stock (MBC-17414) → in QA Garment → QA_Shirt item stock → Stock Summary Parameter wise sum of variants → item search stock → all three equal', { tag: ['@TC_GARM_121', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known.');
  app.meta({ id: 'TC_GARM_121', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stock-parameter');
  await app.waitText('Parameter');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
