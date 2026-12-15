// TC_MCAU_099: Parameter-wise stock report matches stock after purchase, sale and return
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:mobile, trade:computer, reports, stock, regression
// Preconditions:
//   - Manual steps: purchase 5 serials -> sell 2 -> sale return 1 -> open Parameter-wise Stock Summary
//   - KB: jira:MBC-18301 ('check parameter wise stock report' impact area); inventory-a-stock-reorder-barcode.md 4.3
// Expected:
//   - Closing = 4 serials; the returned serial is listed again
// Destructive: yes
// Sources:
//   - careportal:307767; inventory-a-stock-reorder-barcode.md 4.3 (title 'Stock Summary : Parameter-Wise', ssp-default / ssps-detail serial-wise)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Parameter-wise stock matches stock after purchase, sale and return → in QA GST Mobile Trade → purchase 5 serials, sell 2, return 1 → Parameter-wise Stock Summary closing 4, the returned serial listed again', { tag: ['@TC_MCAU_099', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Stock Summary Parameter wise (report/stock-parameter) asks for item / group / store / dates in a window that has not been recorded, and its column ids come from the server (Attribute<n> renamed to the parameter names) - not known. Also needs a 5-serial purchase, a 2-serial sale and a return.');
  app.meta({ id: 'TC_MCAU_099', createsData: true });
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
