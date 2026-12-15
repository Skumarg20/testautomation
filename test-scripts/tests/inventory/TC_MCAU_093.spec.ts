// TC_MCAU_093: Regression: stock transfer of an IMEI item does not raise 'Batch not found' (MBC-14625)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:mobile, inventory, regression, hand-written, not-run-yet
// Preconditions:
//   - Data: mobile item with an IMEI in stock in the main store; a second store
//   - Manual steps: Stock Management > stock transfer -> item -> pick the IMEI -> Save
//   - KB: jira:MBC-14625 / support:MB-34394 ('In Mobile Trade setup, Batch not found error occurring while making stock transfer', Done)
// Expected:
//   - Transfer saves without 'Batch not found'; the IMEI moves to the target store
// Sources: jira:MBC-14625; TC_GARM_056; TC_MCAU_047 (QA_Item_IMEI_OP)
// FIXME: The IMEI pick window of Stock Transfer in Mobile Trade is not recorded (only the garment barcode flow is) and the second store of QA Mobile Trade is not known
import { test, expect } from '../../lib/fixtures';

test('IMEI stock transfer (MBC-14625) → mobile item with an IMEI in Main Store → Stock Transfer → pick the IMEI → save → no "Batch not found", IMEI in the target store', { tag: ['@TC_MCAU_093', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'The IMEI pick window of Stock Transfer in Mobile Trade is not recorded (only the garment barcode flow is) and the second store of QA Mobile Trade is not known');
  app.meta({ id: 'TC_MCAU_093', createsData: true });
  await app.useCompany('QA Mobile Trade');
});
