// TC_GARM_123: Stock report reflects each transaction on the right variant
// Source YAML: test-cases/trades/trade_garment.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:garment, reports, stock, e2e
// Preconditions:
//   - Manual steps: purchase S/Black 5 -> report; sale S/Black 2 -> report; sale return 1 -> report; purchase return 1 -> report
//   - KB: careportal:307766#0 (parameter-wise inventory report of sales and purchases); 09 G9 (PurchaseParameterizeDetails maintains sale, purchase and balance qty)
// Expected:
//   - S/Black closing 5, 3, 4, 3 after each step; other variants unchanged
// Destructive: yes
// Sources:
//   - careportal:307767#1; menu 142659309 'Stock Summary Parameter wise' report/stock-parameter
//   - code KB doc inventory-a-stock-reorder-barcode.md 4.3 (StockSummaryParameter)
//   - test-scripts/tests/sales/TC_GARM_071.spec.ts (QA_Shirt variants)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Stock report reflects each transaction on the right variant → in QA Garment → purchase S/Black 5, sale 2, sale return 1, purchase return 1 → S/Black closing 5, 3, 4, 3 after each step, other variants unchanged', { tag: ['@TC_GARM_123', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known.');
  app.meta({ id: 'TC_GARM_123', createsData: true });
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
