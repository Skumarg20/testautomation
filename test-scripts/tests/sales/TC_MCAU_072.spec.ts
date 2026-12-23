// TC_MCAU_072: Sale Bill amount and GST from the selected serials' sale rates
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: serials with sale rates 15000 and 16000; item GST 18%, Calculation Type Exclusive
//   - Manual steps: Sale Bill -> select both serials -> OK
//   - KB: 09 doc G7/G8 (sale row quantity = SUM(qty), rate = amount sum / quantity; serial rows rate = totalAmount / totalquantity :17219; at save per-parameter amount = qty x rate column chosen by DefaultBillingRate :17314)
// Expected:
//   - Item row qty 2, rate 15500, amount 31000; GST 5580; bill total 36580 before round-off
// Sources: 09 doc G7/G8 (from the case); TC_MCAU_073 (serial window, passed)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Serial sale rates → item GST 18% Exclusive → serials with sale rates 15000 and 16000 → select both → row qty 2, rate 15500, amount 31000, GST 5580, total 36580', { tag: ['@TC_MCAU_072', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA serial item has per-serial sale rates 15000 / 16000 (QA_Item_IMEI: S.Rate 10000 for every serial) and no IMEI item exists in a GST mobile/computer company in a passing spec');
  app.meta({ id: 'TC_MCAU_072', createsData: false });
  // Open the QA test company QA GST Mobile Trade (the library puts it back to its baseline first)
  await app.useCompany('QA GST Mobile Trade');
  // Control Room: Calculation Type in Sale #1 = Exclusive for this test (GST added on top; put back after it)
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   sale bill, serial item, tick both serials, Save (TC_MCAU_073)
  //   qty 2, rate 15500, amount 31000, GST 5580 (18 %), total 36580
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
