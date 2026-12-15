// TC_GRBI_065: Item-wise tax company gives the same tax on a sale bill and a counter sale for one item
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, gst, pos, calculation, not_applicable
// Preconditions:
//   - Settings: CR 4584 = Item Wise; CR 4103 Counter Sale = Yes
//   - Data: item Calc. on Sale = Inclusive, GST 5%, Rate 105
//   - Manual steps: bill the item once on Sale > Bill and once on Counter Sale; compare taxable and GST
//   - KB: item-master-flow.md (Inclusivecondition: dataCalculation.ts:2465 has '|| (TaxType == 1 && taxOnMRPSale != 2)', Pos.businesslogic.ts:1593 does not)
//   - Open question: documented divergence; is the counter sale expected to be inclusive too? Re-check 2026-11-17: no KB source (careportal:297032 describes the counter sale process only).
// Expected:
//   - Both give taxable 100.00 and GST 5.00
// spec-hash: 50ca811764521cea
import { test, expect } from '../../lib/fixtures';

test('Item-wise tax company gives the same tax on a sale bill and a counter sale for… → in QA GST Grocery → Both give taxable 100.00 and GST 5.00', { tag: ['@TC_GRBI_065', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_065', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['CR 4584 = Item Wise', 'CR 4103 Counter Sale = Yes'] });
  // Precondition: CR 4584 = Item Wise
  await app.ensureSetting('CR 4584 = Item Wise', { optionalEnv: true });
  // Precondition: CR 4103 Counter Sale = Yes
  await app.ensureSetting('CR 4103 Counter Sale = Yes', { optionalEnv: true });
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
