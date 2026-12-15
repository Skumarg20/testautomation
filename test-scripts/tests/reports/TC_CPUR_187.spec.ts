// TC_CPUR_187: Re-order on Minimum Basis - min 1,100, closing 400 gives re-order 700
// Source YAML: test-cases/trades/common_purchase_stock.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reorder, calculation
// Preconditions:
//   - Data: item min qty 1,100, closing stock 400
//   - Manual steps: Report -> Inventory Report -> Re-order -> Settings -> Re-order Based on = Minimum Bases -> generate
//   - KB: careportal:299619#0/#1 (Minimum Basis = Defined Minimum Quantity - Closing Stock)
// Expected:
//   - Re-order quantity 700 for the item
// Sources:
//   - careportal:299619#0/#1 (Minimum Basis = Defined Minimum Quantity - Closing Stock)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Re-order on Minimum Basis → item min 1,100, closing 400 → Re-order report, Settings: Re-order Based on = Minimum Bases → generate → re-order quantity 700 (1,100 - 400)', { tag: ['@TC_CPUR_187', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Needs an item with minimum qty 1,100 and closing stock 400 (no such QA item), and the Re-order report Settings window (Re-order Based on = Minimum Bases) has not been recorded.');
  app.meta({ id: 'TC_CPUR_187', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Control+F1');
  await app.waitText('Re-Order');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
