// TC_CSAL_052: Tax on MRP item - GST is backed out of the MRP, not the sale rate
// Source YAML: test-cases/trades/common_sale.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: gst   Priority: p1   Category: CORE
// Tags: trade:all, gst, calculation, unverified
// Preconditions:
//   - Settings: Control Room Calculation type = Item Wise
//   - Data: item 'Calc. on Sale' = Tax on MRP (Inc.), MRP 112, sale rate 100, GST 12%
//   - Manual steps: Sale > Bill -> item qty 1, then qty 2 -> compare tax
//   - KB: sales-purchase/08 CALC-TAX-04; transaction-flow.md 7ad; careportal:296904#0, jira:MBC-18454 (re-checked)
//   - Open question for PO: re-checked KB - careportal:296904 lists 'Tax on MRP (inc.)' as a Calculation Type in Sale without a formula; jira:MBC-18454 is a GST-on-MRP complaint. Sale code uses MRP without quantity (purchase uses MRP x qty) - is tax for qty 2 meant to be on 224?
// Expected:
//   - Qty 1: tax = 112 x 12/112 = 12.00 although the rate is 100; displayed amount = discounted amount + tax
//   - Qty 2: tax should be 24.00 (MRP x qty); KB flags that sale may compute 12.00 - record the actual value
// Destructive: yes
// Sources:
//   - sales-purchase/08 CALC-TAX-04; transaction-flow.md 7ad; careportal:296904#0, jira:MBC-18454
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Tax on MRP item: GST is backed out of the MRP, not the sale rate → in QA GST Chemist → item Tax on MRP (Inc.), MRP 112, rate 100, 12% → qty 1: tax 12.00 (112 x 12 / 112) → qty 2: tax 24.00 expected', { tag: ['@TC_CSAL_052', '@p1', '@gst'] }, async ({ app }) => {
  test.fixme(true, 'Open question for the PO in the case: is tax for qty 2 meant to be on MRP x qty (224) or on MRP (112)? No QA item has Calc. on Sale = Tax on MRP (Inc.) either.');
  app.meta({ id: 'TC_CSAL_052', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
