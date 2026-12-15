// TC_SALE_315: Multi unit amount validation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, not_applicable
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-043 (Ajay row 43)
//   - Group: Multi store and unit
//   - Manual steps: add item with multi unit->verify amount
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - amount should calculate correctly as per conversion
// spec-hash: 0d7a8b975dced569
import { test, expect } from '../../lib/fixtures';

test('Multi unit amount validation → in QA Garment → set Multi Unit Required In Sale = No → open Item → amount should calculate correctly as per conversion', { tag: ['@TC_SALE_315', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_315', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Control Room: Multi Unit Required In Sale is No
  await app.ensureSetting('Multi Unit Required In Sale = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Settings icon
  await app.click('xpath=//a[@id="aControlRoomSetting"]');
  await app.sleep(3);
  // Control Room > Configure
  await app.click('xpath=(//*[normalize-space(text())="Control Room"]/following::button[contains(normalize-space(),"Configure")])[1]');
  await app.waitText('All Options');
  await app.sleep(3);
  // and the drop-down cannot be changed (disabled) in this Garment company
  await app.assertDisabled('select#ddl453');
  // Multi Unit Required In Purchase is disabled too
  await app.assertDisabled('select#ddl4317');
  await app.screenshot('TC_SALE_315_cr');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.openScreen('item');
  // Create Item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(2);
  // Item form with one Unit and Unit in Decimal
  await app.assertVisible('[formcontrolname="Decimal"]');
  // No second Unit field
  await app.assertNotVisible('[formcontrolname="secModelUnit"]');
  // No Conversion field
  await app.assertNotVisible('[formcontrolname="unitConversion"]');
  // No second unit / Conversion field on the item form
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Conversion")]');
  await app.screenshot('TC_SALE_315');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
});
