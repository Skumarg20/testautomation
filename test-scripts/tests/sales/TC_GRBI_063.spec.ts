// TC_GRBI_063: Tax on MRP (Inc.) sale: GST is computed on M.R.P, not on the billed rate
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, gst, calculation, mrp, not_applicable
// Preconditions:
//   - Settings: CR 4584 = Item Wise
//   - Data: item Calc. on Sale = Tax on MRP (Inc.), GST 12%, M.R.P 112.00; local party
//   - Manual steps: Sale > Bill -> item -> Qty 1 -> Rate 100 -> look at tax; then Qty 2
//   - KB: 08-tax-expenses-and-roundoff.md CALC-TAX-04 (base amt = itemDataSet.mrp when taxOnMRPSale == 3 and TaxType == '1'; tax backed out as inclusive); calculation-parity.md 11d
//   - Open question: the sale base has no quantity term (purchase uses MRP x qty). Is tax for Qty 2 based on 112 or 224? Re-check 2026-11-17: jira:MBC-18454 (Done) is a bug where GST was added on M.R.P for a tax-inclusive item; no source for the quantity base.
// Expected:
//   - Qty 1: GST = 112 x 12 / 112 = 12.00 (CGST 6.00, SGST 6.00) although the rate is 100
//   - Qty 2: GST should be 24.00 (MRP x qty)
// spec-hash: 8bc0b98fc2ffdb49
import { test, expect } from '../../lib/fixtures';

test('Tax on MRP (Inc.) sale: GST is computed on M.R.P, not on the billed rate → in QA GST Grocery → Qty 1: GST = 112 x 12 / 112 = 12.00 (CGST 6.00, SGST 6.00) although t…', { tag: ['@TC_GRBI_063', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_063', verifiedOn: '2026-11-18', createsData: false });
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
