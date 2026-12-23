// TC_CPUR_174: Physical stock changes the stock only after it is processed
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, stock, physical, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: item stock 20
//   - Manual steps: save a physical stock entry actual 17 -> check stock -> Process the entry from the list -> check stock
//   - Open question: re-checked KB - careportal:302895 covers roll back/delete of a physical stock entry, jira:MBC-12895 'Physical Stock Entry Not Update' was a defect; whether a small entry is processed on save is not documented.
//   - KB: codekb md inventory-transaction/verification-backend-2026-11-02.md 3.2 (Usp_ProcessPhysicalStock), physical-stock-and-stock-transfer.md 5.3, support:cluster:stock:stock_adjust:1; careportal:302895#3, jira:MBC-12895 (re-checked)
// Expected:
//   - After Process the entry shows Processed and the item stock is 17
// Sources: verification-backend-2026-11-02.md 3.2, careportal:302895
// FIXME: The Physical Stock screen and its Process action are not recorded; whether an entry is processed on save is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('Physical stock changes stock only after Process → item stock 20 → physical stock entry actual 17 → stock unchanged → Process → Processed, stock 17', { tag: ['@TC_CPUR_174', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'The Physical Stock screen and its Process action are not recorded; whether an entry is processed on save is an open question in the case');
  app.meta({ id: 'TC_CPUR_174', createsData: true });
  await app.useCompany('QA GST Billing General');
});
