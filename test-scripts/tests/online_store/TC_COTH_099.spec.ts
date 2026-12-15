// TC_COTH_099: Converted online order reduces stock and posts the party ledger and sale register
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: online_store   Priority: p1   Category: CORE
// Tags: trade:all, e2e, online-store, hand-written, not-run-yet
// Preconditions:
//   - Data: item stock 10; seeded order of 2 for a customer
//   - Manual steps: convert and save the bill; open Stock report, party ledger, Sale Register
//   - KB: careportal:308718 (convert then Save creates the sale bill); OnlineStore.cs StatusUpdation (convertedBillLinkid)
// Expected:
//   - Stock 8; ledger has the bill debit equal to the bill amount; Sale Register lists the bill
// Sources: careportal:308718; OnlineStore.cs StatusUpdation
// FIXME: Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists
import { test, expect } from '../../lib/fixtures';

test('Converted order posts stock and ledger → item stock 10, order of 2 → convert and save → stock 8, party ledger debit = bill amount, Sale Register lists the bill', { tag: ['@TC_COTH_099', '@p1', '@online_store'] }, async ({ app }) => {
  test.fixme(true, 'Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists');
  app.meta({ id: 'TC_COTH_099', createsData: true });
  await app.useCompany('QA GST Billing General');
});
