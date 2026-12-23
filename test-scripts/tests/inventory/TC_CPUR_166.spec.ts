// TC_CPUR_166: Store transfer does not change the item master rates
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, transfer, rates, regression, hand-written, not-run-yet
// Preconditions:
//   - Data: items with sale rate 980 noted
//   - Manual steps: Store Transfer of those items at another rate -> Save -> open the items
//   - KB: support:MB-35641 (customer does not want rates updated after store transfer), related fix MBC-15321
// Expected:
//   - Item master rates are unchanged after the transfer
// Sources: support:MB-35641, MBC-15321; TC_GARM_056
// FIXME: Store transfer of a normal (non-parameter) item and the item master rate fields are not recorded together; for the recorded QA_Shirt transfer the rate is per barcode and no rate column is recorded
import { test, expect } from '../../lib/fixtures';

test('Store transfer keeps item rates → note item sale rate → Store Transfer at another rate → save → item master rates unchanged', { tag: ['@TC_CPUR_166', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'Store transfer of a normal (non-parameter) item and the item master rate fields are not recorded together; for the recorded QA_Shirt transfer the rate is per barcode and no rate column is recorded');
  app.meta({ id: 'TC_CPUR_166', createsData: true });
  await app.useCompany('QA GST Billing General');
});
