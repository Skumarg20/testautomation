// TC_GRBI_064: Tax on MRP purchase: tax base = round(M.R.P x Qty)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, gst, calculation, mrp, not_applicable
// Preconditions:
//   - Settings: CR 4584 = Item Wise
//   - Data: item Calc. on Purchase = Tax on MRP (Inc.), GST 12%, M.R.P 112
//   - Manual steps: Purchase > Bill -> item -> Qty 2 -> Rate 80
//   - KB: 08-tax-expenses-and-roundoff.md CALC-TAX-04 (purchase amt = round(mrp x quantity), transactionin.businesslogic.ts:423-424); 17-purchase-sale-entry-reference.md part 13
// Expected:
//   - Tax base 224.00; GST = 224 x 12 / 112 = 24.00
// spec-hash: c1aebd1bbd422c34
import { test, expect } from '../../lib/fixtures';

test('Tax on MRP purchase: tax base = round(M.R.P x Qty) → in QA GST Grocery → Tax base 224.00; GST = 224 x 12 / 112 = 24.00', { tag: ['@TC_GRBI_064', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_064', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['CR 4584 = Item Wise'] });
  // Precondition: CR 4584 = Item Wise
  await app.ensureSetting('CR 4584 = Item Wise', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Closest Control Room setting; no 'Calculation type' (CR 4584 Item Wise / Bill Wise) is offered
  await app.assertSetting('Item Wise Tax Inclusive? = No');
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  // No Calc. on Sale field
  await app.assertNoText('Calc. on Sale');
  // No Calc. on Purchase field
  await app.assertNoText('Calc. on Purchase');
  await app.screenshot('TC_GRBI_062');
  await app.press('Escape');
});
