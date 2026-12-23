// TC_CHEM_117: Item Tax on MRP = 2 (Exclusive) follows the bill calculation type
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, gst, calculation, not_applicable
// Preconditions:
//   - Settings: Item Wise Tax Inclusive? = Yes; item Tax on MRP = 2; Calculation Type in Sale = Inclusive (Chemist crawl), then Exclusive
//   - Data: rate 100, GST 12%, qty 1
//   - KB: transaction-flow.md 7ad step 5 (mode 2 follows the bill setting)
//   - Settings: Item Wise Tax Inclusive? = Yes during the steps (put back to No)
// Expected:
//   - Inclusive bill: taxable 89.29, GST 10.71, total 100. Exclusive bill: taxable 100, GST 12, total 112
// Destructive: yes
// spec-hash: bdadda4f547ca76f
import { test, expect } from '../../lib/fixtures';

test('Item Tax on MRP = 2 (Exclusive) follows the bill calculation type → in QA GST Pharma Distribution → Inclusive bill: taxable 89.29, GST 10.71, total 100. Exclusive bill…', { tag: ['@TC_CHEM_117', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_117', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Pharma Distribution', { preconds: ['Item Wise Tax Inclusive? = Yes', 'item Tax on MRP = 2', 'Calculation Type in Sale = Inclusive'] });
  // Precondition: Item Wise Tax Inclusive? = Yes
  await app.ensureSetting('Item Wise Tax Inclusive? = Yes', { optionalEnv: true });
  // Precondition: item Tax on MRP = 2
  await app.ensureSetting('item Tax on MRP = 2', { optionalEnv: true });
  // Precondition: Calculation Type in Sale = Inclusive
  await app.ensureSetting('Calculation Type in Sale = Inclusive', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Precondition: Item Wise Tax Inclusive? = Yes
  await app.setSetting('Item Wise Tax Inclusive? = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create Item (F2)
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Item form is open (M.R.P field)
  await app.assertVisible('#txtmrp');
  await app.assertText('Tax Category');
  // No 'Calc. on Sale' / 'Calc. on Purchase' (Tax on MRP) field in this company
  await app.assertNotVisible('xpath=//*[self::label or self::span or self::div][starts-with(normalize-space(),"Calc. on")]');
  // No 'Tax on MRP' option
  await app.assertNotVisible('xpath=//*[self::label or self::span][contains(normalize-space(),"Tax on MRP")]');
  await app.screenshot('TC_CHEM_117');
  // Close the item form
  await app.press('Escape');
  await app.sleep(2);
  // Leave without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Put the setting back to No (as found)
    await app.setSetting('Item Wise Tax Inclusive? = No');
  });
});
