// TC_COTH_098: After converting an online order to a bill the order shows Converted, not Convert
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: online_store   Priority: p1   Category: CORE
// Tags: trade:all, online-store, hand-written, not-run-yet
// Preconditions:
//   - Data: seeded pending online order
//   - Manual steps: Convert To Order -> sale bill opens -> Save -> back to dashboard -> refresh
//   - KB: support MB-37180 (status stayed Convert); OnlineStore.cs:573-603
// Expected:
//   - Order status Converted; Convert action is no longer offered for it
// Sources: support MB-37180; OnlineStore.cs:573-603
// FIXME: Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists
import { test, expect } from '../../lib/fixtures';

test('Converted online order shows Converted → Convert To Order → sale bill → Save → dashboard → refresh → status Converted, no Convert action', { tag: ['@TC_COTH_098', '@p1', '@online_store'] }, async ({ app }) => {
  test.fixme(true, 'Needs a seeded pending online order; no way to create one without a real customer order (online store ordering is outside the QA companies) and no seeding step exists');
  app.meta({ id: 'TC_COTH_098', createsData: true });
  await app.useCompany('QA GST Billing General');
});
