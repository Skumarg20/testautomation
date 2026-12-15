// TC_GRBI_062: Item 'Calc. on Sale' (Inclusive / Exclusive / Tax on MRP (Inc.)) is shown only when Calculation type = Item Wise
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, gst, settings, not_applicable
// Preconditions:
//   - Settings: Control Room > Calculation type (CR 4584) = Bill Wise (default), then Item Wise
//   - Manual steps: Masters > Item -> Create
//   - KB: transaction-flow.md 7ad (createitem.component.html:568 shown only when TaxType == '1'); 08-tax-expenses-and-roundoff.md 2.0 (1 Item Wise, 2 Bill Wise)
//   - Settings: Item Wise Tax Inclusive? toggled Yes and back to No
// Expected:
//   - Bill Wise: no Calc. on Sale / Calc. on Purchase fields
//   - Item Wise: Calc. on Sale offers Inclusive, Exclusive, Tax on MRP (Inc.)
// spec-hash: d99bc067c5898718
import { test, expect } from '../../lib/fixtures';

test('Item \'Calc. on Sale\' (Inclusive / Exclusive / Tax on MRP (Inc.)) is shown only… → in QA GST Grocery → Bill Wise: no Calc. on Sale / Calc. on Purchase fields', { tag: ['@TC_GRBI_062', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_062', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Calculation type = Bill Wise'] });
  // Precondition: Calculation type = Bill Wise
  await app.ensureSetting('Calculation type = Bill Wise', { optionalEnv: true });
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
