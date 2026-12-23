// TC_COTH_196: Daily flow 25: upload item, receive seeded order, convert, receive cash - store, stock and outstanding agree
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: online_store   Priority: p1   Category: CORE
// Tags: trade:all, e2e, online-store, hand-written, not-run-yet
// Preconditions:
//   - Data: store created; item uploaded; seeded order of 2 (no real customer order)
//   - Manual steps: convert -> save bill -> Receipt full -> check order status, stock, outstanding
//   - KB: library TC_OS_008 (converted totals); support MB-37180
// Expected:
//   - Order Converted; stock -2; outstanding 0 after receipt; store item list stock equals Stock Summary
// Sources: library TC_OS_008; support MB-37180
// FIXME: Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists; creating an online store is also outside the QA scope
import { test, expect } from '../../lib/fixtures';

test('Online store daily flow → upload item → seeded order of 2 → convert → save → full receipt → order Converted, stock -2, outstanding 0, store list stock = Stock Summary', { tag: ['@TC_COTH_196', '@p1', '@online_store'] }, async ({ app }) => {
  test.fixme(true, 'Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists; creating an online store is also outside the QA scope');
  app.meta({ id: 'TC_COTH_196', createsData: true });
  await app.useCompany('QA GST Billing General');
});
