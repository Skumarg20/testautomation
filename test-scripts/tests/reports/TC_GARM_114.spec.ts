// TC_GARM_114: Stock Summary Parameter wise opens from Report and lists stock per variant
// Source YAML: test-cases/trades/trade_garment.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:garment, reports, stock
// Preconditions:
//   - Data: QA_Shirt S/Black 2, M/Red 3
//   - Manual steps: Report > Inventory > Stock Summary Parameter wise (route report/stock-parameter)
//   - KB: careportal:307767#1; menu 142659309 'Stock Summary Parameter wise' report/stock-parameter
// Expected:
//   - One row per variant with opening, inward, outward and closing qty; S/Black closing 2, M/Red 3
// Sources:
//   - careportal:307767#1; menu 142659309 'Stock Summary Parameter wise' report/stock-parameter
//   - code KB doc inventory-a-stock-reorder-barcode.md 4.3 (StockSummaryParameter)
//   - test-scripts/tests/sales/TC_GARM_071.spec.ts (QA_Shirt variants)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Stock Summary Parameter wise lists stock per variant → in QA Garment → Report > Inventory > Stock Summary Parameter wise → one row per variant with opening, inward, outward, closing → S/Black 2, M/Red 3', { tag: ['@TC_GARM_114', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known.');
  app.meta({ id: 'TC_GARM_114', createsData: false });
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
