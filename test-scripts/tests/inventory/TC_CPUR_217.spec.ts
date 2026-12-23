// TC_CPUR_217: Document-only purchase types do not change the supplier balance
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, ledger, e2e, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ supplier balance noted
//   - Manual steps: create purchase challan, purchase order, purchase quotation, stock receive, purchase return challan for the supplier -> check balance after each; then a purchase bill
//   - KB: codekb md datatype-reference ('document-only' types 16, 18, 24, 19, 21, 23 publish no ledger-balance event; posting types move party balances)
// Expected:
//   - Balance is unchanged after each document-only type and changes only after the purchase bill
// Sources: codekb datatype-reference (types 16, 18, 24, 19, 21, 23)
// FIXME: Purchase challan, quotation and return challan entry flows are not recorded in any passing spec (only Stock Receive / Purchase Bill are); write once they are recorded. Stock Receive alone is covered by TC_CPUR_150
import { test, expect } from '../../lib/fixtures';

test('Document-only types keep the supplier balance → challan, order, quotation, stock receive, return challan → balance unchanged after each → purchase bill changes it', { tag: ['@TC_CPUR_217', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'Purchase challan, quotation and return challan entry flows are not recorded in any passing spec (only Stock Receive / Purchase Bill are); write once they are recorded. Stock Receive alone is covered by TC_CPUR_150');
  app.meta({ id: 'TC_CPUR_217', createsData: true });
  await app.useCompany('QA GST Billing General');
});
