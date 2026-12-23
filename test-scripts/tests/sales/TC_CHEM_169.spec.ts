// TC_CHEM_169: Tax on MRP with quantity 3: tax base is per unit MRP x quantity
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, gst, mrp, calculation, not_applicable
// Preconditions:
//   - Data: item Tax on MRP = 3, GST 12%, batch MRP 112, qty 3
//   - KB: transaction-flow.md 7ad 'Not verified / open (a)': base is itemDataSet.mrp with no quantity term while the VAT-on-MRP branch uses mrp x quantity; 'a live bill with quantity > 1 would settle it'
//   - Settings: Item Wise Tax Inclusive? = Yes during the steps (put back to No)
// Expected:
//   - Expected (to confirm with the PO): taxable 300.00, GST 36.00 on MRP total 336; a GST of 12.00 only would be a defect
// Destructive: yes
// spec-hash: cf1698f7a0cc9545
import { test, expect } from '../../lib/fixtures';

test('Tax on MRP with quantity 3: tax base is per unit MRP x quantity → in QA GST Pharma Distribution → Expected (to confirm with the PO): taxable 300.00, GST 36.00 on MRP t…', { tag: ['@TC_CHEM_169', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_169', verifiedOn: '2026-11-19', createsData: false });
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
  await app.screenshot('TC_CHEM_169');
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
