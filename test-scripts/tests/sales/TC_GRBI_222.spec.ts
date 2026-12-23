// TC_GRBI_222: Counter Sale with negative stock not allowed refuses a quantity above stock
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes; Counter Sale tab > negative stock allowed (negativeAllowed) = No; user power 22 'Negative stock allowed - Counter Sale' = No
//   - Data: an item with stock 2
//   - Manual steps: Alt+A -> customer 1 -> add the item Qty 5
//   - Open question: exact message text in counter sale; the KB says the backend has no validation guard in InsertUpdateCounterSale. Re-check 2026-11-17: no counter-sale message found; careportal:296803 covers the sale-bill 'Stock Going in Negative' option (Yes = indicate only); jira:MBC-6751 and jira:MBC-1594 are Done bug fixes.
//   - KB: ContRoomSettingCounterSale form field negativeAllowed, user power 22, verification-backend-2026-11-02.md 4.1 (BLL InsertUpdateCounterSale has no validation guards), jira:MBC-1594
// Expected:
//   - The quantity 5 is not accepted and stock does not go below 0
// Sources: ContRoomSettingCounterSale negativeAllowed (from the case); backend/knowledge/sale.yaml Counter Sale; TC_CSAL_114
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Counter Sale above stock → Counter Sale = Yes, negative stock not allowed → item with stock 2 → Qty 5 → quantity not accepted', { tag: ['@TC_GRBI_222', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Open question in the case: the Counter Sale message is unknown and the KB says the server has no stock guard for counter sale (sale.yaml: stock check skipped for counter sale lines); the Counter Sale grid cells were never recorded');
  app.meta({ id: 'TC_GRBI_222', createsData: false });
  // Open the QA test company QA Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA Billing General');
  // Control Room: Counter Sale = Yes for this test (QA Billing General baseline Yes; put back after it)
  await app.ensureSetting('Counter Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  // Not established (see the fixme reason):
  //   customer 1, item with stock 2, Qty 5
  //   expected: quantity refused, stock not below 0 (message unknown)
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
