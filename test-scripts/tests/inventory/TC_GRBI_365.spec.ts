// TC_GRBI_365: Free quantity from a scheme reduces stock along with the sold quantity
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:grocery, trade:billing, schemes, stock, hand-written, not-run-yet
// Preconditions:
//   - Data: Tata Salt 1kg stock 50; scheme 'Salt 5+1'
//   - Manual steps: Sale bill -> Tata Salt qty 10 (free 2 if the scheme multiplies, else 1) -> Save -> open Stock / Item ledger for Tata Salt
//   - KB: calculation-parity.md 7 ('scheme application is FRONTEND ONLY, and free-goods depletion is BACKEND ONLY'); glossary 'free quantity' (free and freeRemainingQty saved)
// Expected:
//   - Closing stock = 50 - 10 - free (e.g. 38 when free = 2)
// Sources: calculation-parity.md 7
// FIXME: Needs a QA item with a quantity scheme (the case data Tata Salt / "Salt 5+1" is not QA data and no QA scheme is recorded); the free quantity (1 or 2) is itself open in the case
import { test, expect } from '../../lib/fixtures';

test('Scheme free qty reduces stock → Tata Salt 1kg stock 50, scheme Salt 5+1 → sale qty 10 → closing 50 - 10 - free', { tag: ['@TC_GRBI_365', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'Needs a QA item with a quantity scheme (the case data Tata Salt / "Salt 5+1" is not QA data and no QA scheme is recorded); the free quantity (1 or 2) is itself open in the case');
  app.meta({ id: 'TC_GRBI_365', createsData: true });
  await app.useCompany('QA GST Grocery');
});
