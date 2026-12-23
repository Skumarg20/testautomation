// TC_COTH_172: Daily flow 1: new item and supplier, purchase 10 - stock shows 10 at the purchase rate
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, e2e, hand-written, not-run-yet
// Preconditions:
//   - Data: create item QA-E2E-<run> (GST 12%) and supplier QA-SUP-<run> with GSTIN
//   - Manual steps: Purchase bill 10 qty @100 -> save; open Stock Summary and Item ledger
//   - KB: careportal:296545 (Purchase Bill process)
// Expected:
//   - Stock Summary closing qty 10, value 1000; item ledger shows the purchase as inward 10
// Sources: TC_COTH_173 (purchase bill), TC_058-TC_067 (item master); careportal:296545
// FIXME: The Stock Summary and Item Ledger report screens (columns, filters) are not recorded in any spec, and a new supplier with GSTIN needs a valid GSTIN that is not invented here
import { test, expect } from '../../lib/fixtures';

test('New item and supplier, purchase 10 → create item QA-E2E-<run> (GST 12%) and supplier QA-SUP-<run> → purchase 10 @ 100 → Stock Summary closing 10, value 1,000; item ledger inward 10', { tag: ['@TC_COTH_172', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'The Stock Summary and Item Ledger report screens (columns, filters) are not recorded in any spec, and a new supplier with GSTIN needs a valid GSTIN that is not invented here');
  app.meta({ id: 'TC_COTH_172', createsData: true });
  await app.useCompany('QA GST Billing General');
});
