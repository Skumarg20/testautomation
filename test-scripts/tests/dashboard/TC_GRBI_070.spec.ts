// TC_GRBI_070: Grocery: Revise MRP also renames the MRP batch to the new M.R.P
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: dashboard   Priority: p1   Category: CORE
// Tags: trade:grocery, mrp, stock
// Preconditions:
//   - Data: Supermarket company; item with stock at M.R.P batch 112.00; HSN changed 12% to 5%
//   - Manual steps: Revise Mrp On Tax Change -> tick Change MRP -> Save -> Sale > Bill -> pick the item
//   - KB: locking-format-merge-gst.md 5.3 (usb_savegst2mrp: for @bustype = 17 it also sets batchname to the new MRP text, :313-320)
// Expected:
//   - The MRP popup shows the stock under M.R.P 105.00 (batch name and M.R.P both 105.00)
//   - In a Billing [General] company the batch name is not changed
// Destructive: yes
// Sources:
//   - locking-format-merge-gst.md 5.3 (usb_savegst2mrp, itembatchratehistory)
//   - test-scripts/tests/dashboard/TC_GRBI_066.spec.ts (route /other/Revised-Mrp-On-Tax-Charge, passed)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Grocery: Revise MRP also renames the MRP batch → in QA GST Grocery → Revise Mrp On Tax Change, tick Change MRP, Save → Sale bill, pick the item → MRP popup shows the stock under M.R.P 105.00 (batch name and M.R.P 105.00)', { tag: ['@TC_GRBI_070', '@p1', '@dashboard'] }, async ({ app }) => {
  test.fixme(true, 'Needs an HSN whose GST changed 12% -> 5% and an item with stock at M.R.P 112.00; QA GST Grocery has no HSN tax change (TC_GRBI_066: the page lists no HSN), and changing an HSN rate would move every other test of the company.');
  app.meta({ id: 'TC_GRBI_070', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/other/Revised-Mrp-On-Tax-Charge');
  await app.waitText('Revise Mrp On Tax Change');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
