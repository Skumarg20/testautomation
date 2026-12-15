// TC_MCAU_096: Serial-wise stock detail lists in-stock IMEIs and excludes sold ones
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:mobile, trade:computer, reports, stock
// Preconditions:
//   - Data: 5 serials purchased, 2 sold
//   - Manual steps: Stock Summary Parameter-wise -> drill into the serial item (serial-wise detail)
//   - KB: inventory-a-stock-reorder-barcode.md 4.3 (ssps-detail = serial-wise drill-down)
// Expected:
//   - 3 serials are listed as in stock; the 2 sold serials are not in closing stock
// Sources:
//   - careportal:307767; inventory-a-stock-reorder-barcode.md 4.3 (title 'Stock Summary : Parameter-Wise', ssp-default / ssps-detail serial-wise)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Serial-wise stock detail lists in-stock IMEIs and excludes sold ones → in QA GST Mobile Trade → 5 serials purchased, 2 sold → Parameter-wise drill into the serial item → 3 serials in stock, the 2 sold not listed', { tag: ['@TC_MCAU_096', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known. Also needs 5 purchased / 2 sold serials of one item.');
  app.meta({ id: 'TC_MCAU_096', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stock-parameter');
  await app.waitText('Parameter');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
