// TC_GRBI_223: Counter Sale with stock available does not drive stock negative (regression MBC-6751)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: an item with stock 10 in unit-1, multi unit item (e.g. strip/box) optional
//   - Manual steps: Alt+A -> add the item Qty 3 -> check stock in item list and F4 item ledger
//   - KB: jira:MBC-6751 (counter sale made stock go negative by the same quantity although stock was available), support:cluster:sale:pos:6 (hold stock 0 error on multi-unit item in counter sale)
// Expected:
//   - Stock shows 7 in the item list and in the item ledger; no negative stock and no 'hold stock 0' error
// Sources: jira:MBC-6751 (from the case); TC_CSAL_114 (Counter Sale), TC_CSAL_144 (stock)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Counter Sale stock (MBC-6751) → Counter Sale = Yes → QA_Item_GST12 Qty 3 → item list stock = before - 3, never negative', { tag: ['@TC_GRBI_223', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'The Counter Sale grid (customer id, item, qty cells) was never recorded: only the screen title and the Convert window are known (TC_CSAL_114)');
  app.meta({ id: 'TC_GRBI_223', createsData: false });
  // Open the QA test company QA Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA Billing General');
  // Control Room: Counter Sale = Yes for this test (QA Billing General baseline Yes; put back after it)
  await app.ensureSetting('Counter Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list: stock of QA_Item_GST12
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  // Not established (see the fixme reason):
  //   customer 1, QA_Item_GST12, Qty 3, Enter (row saved by CounterSale/Save)
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Stock = before - 3 (not negative, no hold stock error)
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-3}"]', { note: 'Stock = before - 3 (not negative, no hold stock error)' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
