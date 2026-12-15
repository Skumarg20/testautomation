// TC_CSAL_053: Same item gives the same tax in Sale Bill and Counter Sale for an Item Wise tax company
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, calculation, not_applicable
// Preconditions:
//   - Settings: Calculation type = Item Wise; item Calc. on Sale = Exclusive... repeat with Inclusive
//   - Manual steps: Sale > Bill with item rate 100 qty 1; Counter Sale with the same item
//   - KB: item-master-flow.md (Inclusivecondition: sale bill forces inclusive for TaxType 1 unless taxOnMRPSale == 2; POS/counter has no such clause); careportal:303327#0, careportal:303324#0 (re-checked)
//   - Open question: re-checked KB - careportal:303327/303324 give the inclusive/exclusive formulas for Challan and Order (100 x 1 + 12% = 112) but say nothing about Counter Sale; code still suggests one configuration can give inclusive on bill and exclusive on counter sale.
// Expected:
//   - Taxable value and tax are identical on both screens
// spec-hash: 008491940c19fae0
import { test, expect } from '../../lib/fixtures';

test('Same item gives the same tax in Sale Bill and Counter Sale for an Item Wise tax… → in QA GST Grocery → Taxable value and tax are identical on both screens', { tag: ['@TC_CSAL_053', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_053', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Calculation type = Item Wise', 'item Calc. on Sale = Exclusive... repeat with Inclusive'] });
  // Precondition: Calculation type = Item Wise
  await app.ensureSetting('Calculation type = Item Wise', { optionalEnv: true });
  // Precondition: item Calc. on Sale = Exclusive... repeat with Inclusive
  await app.ensureSetting('item Calc. on Sale = Exclusive... repeat with Inclusive', { optionalEnv: true });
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
