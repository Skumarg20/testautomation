// TC_CSAL_051: Item master 'Calc. on Sale' (Inclusive / Exclusive / Tax on MRP) shows only when tax type is Item Wise
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, gst, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room 'Calculation type' (CR 4584 TaxType) = Item Wise, then Bill Wise
//   - Manual steps: Master > Inventory Master > Item > Create
//   - KB: transaction-flow.md 7ad; sales-purchase/08 CALC-TAX-04 (labels 1 Item Wise, 2 Bill Wise)
// Expected:
//   - Item Wise: field 'Calc. on Sale' with options Inclusive, Exclusive, Tax on MRP (Inc.)
//   - Bill Wise: the field is not shown
// Destructive: yes
// spec-hash: 6858fa751f1009ba
import { test, expect } from '../../lib/fixtures';

test('Item master \'Calc. on Sale\' (Inclusive / Exclusive / Tax on MRP) shows only whe… → in QA GST Billing General → Item Wise: field \'Calc. on Sale\' with options Inclusive, Exclusive, T…', { tag: ['@TC_CSAL_051', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_051', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Control Room \'Calculation type = Item Wise'] });
  // Precondition: Control Room 'Calculation type = Item Wise
  await app.ensureSetting('Control Room \'Calculation type = Item Wise', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Calculation type = Item Wise');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // (YAML value, not used by assert_visible: Calc. on Sale shown)
  await app.assertVisible('xpath=//label[contains(normalize-space(),"Calc. on Sale")]');
  await app.assertOptions('xpath=//label[contains(normalize-space(),"Calc. on Sale")]/following::select[1]', 'Inclusive | Exclusive | Tax on MRP (Inc.)');
  await app.screenshot('TC_CSAL_051_itemwise');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Calculation type = Bill Wise');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // (YAML value, not used by assert_not_visible: Not shown for Bill Wise)
  await app.assertNotVisible('xpath=//label[contains(normalize-space(),"Calc. on Sale")]');
  await app.screenshot('TC_CSAL_051');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
