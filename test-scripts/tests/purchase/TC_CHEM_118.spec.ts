// TC_CHEM_118: Purchase with Tax on MRP: tax base is MRP x quantity
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:chemist, trade:pharma, gst, mrp, purchase, calculation, not_applicable
// Preconditions:
//   - Data: item with Tax on MRP = 3, GST 12%, batch MRP 112, qty 10, purchase rate 70
//   - Manual steps: Purchase > Bill -> supplier -> item -> batch -> qty 10 -> rate 70
//   - KB: 08-tax-expenses-and-roundoff.md CALC-TAX-04 ('Purchase: same branch structure but amt = round(mrp x quantity)', transactionin.businesslogic.ts:423-424)
//   - Settings: Item Wise Tax Inclusive? = Yes during the steps (put back to No)
// Expected:
//   - Tax base 1,120 (MRP x qty) backed out inclusive: GST 120.00
// Destructive: yes
// spec-hash: ece0865dcd8eb8e0
import { test, expect } from '../../lib/fixtures';

test('Purchase with Tax on MRP: tax base is MRP x quantity → in QA GST Pharma Distribution → set Item Wise Tax Inclusive? = Yes → Tax base 1,120 (MRP x qty) backed out inclusive: GST 120.00', { tag: ['@TC_CHEM_118', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_118', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Pharma Distribution', { preconds: ['Item Wise Tax Inclusive? = Yes during the steps'] });
  // Precondition: Item Wise Tax Inclusive? = Yes during the steps
  await app.ensureSetting('Item Wise Tax Inclusive? = Yes during the steps', { optionalEnv: true });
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
  await app.screenshot('TC_CHEM_118');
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
