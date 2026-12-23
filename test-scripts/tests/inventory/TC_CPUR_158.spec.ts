// TC_CPUR_158: Stock Issue more than stock with Stock Negative = No is refused
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, stock, negative, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > Stock Negative = No (setting 151: 1 Yes, 2 No, 3 Item wise)
//   - Data: item stock 3
//   - Manual steps: Stock Issue -> item qty 5 -> Save
//   - KB: codekb md sales-purchase/09 K14 ('Available stock is ' + qty), sales-purchase/14 INT-13 ('<item> Balance Stock:[n]')
// Expected:
//   - Alert shows the available stock (3) and the issue is not saved
// Sources: TC_CPUR_154 (Stock Issue flow), TC_CSAL_078; backend/knowledge/sale.yaml stock check
// FIXME: Stock Negative (setting 151) is in a Configure sub-window, not a Control Room label the library can set, and its QA baseline value is not recorded; the alert text is only known from code ("Available stock is" / "<item> Balance Stock:[n]")
import { test, expect } from '../../lib/fixtures';

test('Stock Issue above stock refused → Stock Negative = No → item stock 3 → Stock Issue qty 5 → alert shows the available stock and nothing is saved', { tag: ['@TC_CPUR_158', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'Stock Negative (setting 151) is in a Configure sub-window, not a Control Room label the library can set, and its QA baseline value is not recorded; the alert text is only known from code ("Available stock is" / "<item> Balance Stock:[n]")');
  app.meta({ id: 'TC_CPUR_158', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
});
