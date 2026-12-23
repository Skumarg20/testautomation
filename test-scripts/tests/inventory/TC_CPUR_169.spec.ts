// TC_CPUR_169: Deleting a store transfer whose moved stock was already sold from the To Store
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, transfer, delete, negative, unverified, hand-written, not-run-yet
// Preconditions:
//   - Settings: Stock Negative = No
//   - Data: transfer 5 to Store-A; 4 sold from Store-A
//   - Manual steps: delete the transfer
//   - Open question: re-checked KB - careportal:296757 covers creating a transfer only; support tickets mention stock mismatch after transfer deletes; no rule about refusing the delete.
//   - KB: codekb md inventory-transaction/physical-stock-and-stock-transfer.md 7.4 T2; careportal:296757#2 (re-checked)
// Expected:
//   - Product owner to confirm; expected business rule: delete is refused (Store-A would go to -4)
// Sources: physical-stock-and-stock-transfer.md 7.4 T2
// FIXME: Expected rule is "Product owner to confirm" in the case (no KB rule about refusing the delete); selling from the To Store is not recorded
import { test, expect } from '../../lib/fixtures';

test('Delete a transfer whose stock was sold → transfer 5 to Store-A, 4 sold from Store-A → delete the transfer → refused (Store-A would go to -4)', { tag: ['@TC_CPUR_169', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'Expected rule is "Product owner to confirm" in the case (no KB rule about refusing the delete); selling from the To Store is not recorded');
  app.meta({ id: 'TC_CPUR_169', createsData: true });
  await app.useCompany('QA Garment');
});
