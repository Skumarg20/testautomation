// TC_MCAU_095: Stock Summary : Parameter-Wise report shows stock per parameter value
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: SUPPORTING
// Tags: trade:mobile, trade:computer, trade:automobile, reports
// Preconditions:
//   - Data: parameter item with stock in Black/128GB and Blue/256GB
//   - Manual steps: Report > Inventory > Stock Summary -> Parameter wise -> select item / group / store / dates
//   - KB: careportal:307767 (Parameter wise Stock Summary report); inventory-a-stock-reorder-barcode.md 4.3 (StockSummaryParameter, title 'Stock Summary : Parameter-Wise', types ssp-default, ssp-detail, ssps-detail serial-wise, dsp-default dump)
// Expected:
//   - Report titled 'Stock Summary : Parameter-Wise' lists one line per parameter combination with its closing qty
// Sources:
//   - careportal:307767; inventory-a-stock-reorder-barcode.md 4.3 (title 'Stock Summary : Parameter-Wise', ssp-default / ssps-detail serial-wise)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Stock Summary : Parameter-Wise shows stock per parameter value → in QA GST Mobile Trade → Stock Summary Parameter wise for a parameter item → title \'Stock Summary : Parameter-Wise\', one line per parameter combination with its closing qty', { tag: ['@TC_MCAU_095', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known.');
  app.meta({ id: 'TC_MCAU_095', createsData: false });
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
