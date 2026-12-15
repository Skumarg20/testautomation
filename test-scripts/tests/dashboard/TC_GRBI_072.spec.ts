// TC_GRBI_072: Saving Revise MRP twice does not revise an already revised item again
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: dashboard   Priority: p1   Category: CORE
// Tags: trade:grocery, trade:billing, mrp, negative
// Preconditions:
//   - Data: item already revised from 112.00 to 105.00
//   - Manual steps: Revise Mrp On Tax Change -> tick Change MRP for the same HSN -> Save again
//   - KB: locking-format-merge-gst.md 5.3 (only items with no row yet in itembatchratehistory are updated)
// Expected:
//   - M.R.P stays 105.00 (not 98.44)
// Destructive: yes
// Sources:
//   - locking-format-merge-gst.md 5.3 (usb_savegst2mrp, itembatchratehistory)
//   - test-scripts/tests/dashboard/TC_GRBI_066.spec.ts (route /other/Revised-Mrp-On-Tax-Charge, passed)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Saving Revise MRP twice does not revise again → in QA GST Grocery → item already revised 112.00 -> 105.00 → Revise Mrp On Tax Change, tick Change MRP, Save again → M.R.P stays 105.00 (not 98.44)', { tag: ['@TC_GRBI_072', '@p1', '@dashboard'] }, async ({ app }) => {
  test.fixme(true, 'Needs an HSN whose GST changed 12% -> 5% and an item with stock at M.R.P 112.00; QA GST Grocery has no HSN tax change (TC_GRBI_066: the page lists no HSN), and changing an HSN rate would move every other test of the company.');
  app.meta({ id: 'TC_GRBI_072', createsData: true });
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
