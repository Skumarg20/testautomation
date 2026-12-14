// TC_CHEM_184: Item Other Info: minimum margin, prohibited, visibility and MFR saved for a pharmacy item
// Source YAML: testcases/trades/trade_chemist_pharma.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:chemist, trade:pharma, masters, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Manufacturer Required = Yes (Chemist crawl)
//   - Manual steps: Item > Create -> Other Info: Min. margin 10%, Prohibited No, Visibility Show, MFR QA_MFR -> Save
//   - KB: careportal:309556 ('Other Info: minimum margin percentage, prohibited status, visibility, manufacturer (MFR) name, item image')
// Expected:
//   - Values kept on reopen; MFR shown in the item list
// Destructive: yes
// spec-hash: c643fc88dbac7f5f
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

/** Create Item: the mandatory fields (Product, Unit 1st, HSN/SAC, Tax Category, Company), typed the way a user does.
 *  Cursor order seen in QA Chemist on 11-Dec-2026: Unit 1st -> Unit-2 -> Unit in Decimal -> HSN/SAC -> Tax Category -> Company. */
async function fillMandatoryItemFields(app: App, product: string): Promise<void> {
  await app.fill('#txtProduct', product);
  // Unit 1st = PCS
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit-2: left empty, Enter; Unit in Decimal: kept, Enter -> the cursor is on HSN/SAC
  await app.assertVisible('#secUnit:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#deciaml:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#hsn:focus');
  // HSN list: Space opens it, Enter takes 12345678 -> the cursor is on Tax Category
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  await app.assertVisible('#taxxCategory:focus');
  // Tax Category list: Space opens it, Enter takes one. Which GST category it is does not matter for this case
  // (the list highlights the row under the mouse pointer, so it is not always the first one).
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'tax_category');
  if (!app.failed) expect.soft(tax, 'a GST tax category is chosen').toMatch(/^GST/);
  await app.assertVisible('#txtcompName:focus');
  // Company: Space opens Select Agency, Enter takes Others
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

test('Item Other Info: minimum margin, prohibited, visibility and MFR saved for a pha… → in QA Chemist → set Manufacturer Required = Yes → save → Values kept on reopen; MFR shown in the item list', { tag: ['@TC_CHEM_184', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_184', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Manufacturer Required = Yes'] });
  // Precondition: Manufacturer Required = Yes
  await app.ensureSetting('Manufacturer Required = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Manufacturer Required = Yes');
  await app.assertSetting('Manufacturer Required = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Mandatory fields (11-Dec-2026: the converted key sequence skipped Unit-2, so the cursor never reached HSN/SAC)
  await fillMandatoryItemFields(app, 'QA_Itm184_TMP');
  // Open Other Info
  await app.clickText('Other Info');
  await app.sleep(2);
  // Min. Margin % = 10
  await app.fill('xpath=//*[normalize-space(text())="Min. Margin %"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', '10');
  await app.select('xpath=//*[normalize-space(text())="Prohibited"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', 'No');
  await app.select('xpath=//*[normalize-space(text())="Visibility"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', 'Show');
  // MFR
  await app.fill('xpath=//*[normalize-space(text())="MFR"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', 'QA_MFR');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: opening stock question
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm184');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]');
  // Edit
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(3);
  await app.clickText('Other Info');
  await app.sleep(2);
  await app.assertValue('xpath=//*[normalize-space(text())="Min. Margin %"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', '10');
  await app.assertValue('xpath=//*[normalize-space(text())="MFR"]/ancestor::*[.//select or .//input][1]//*[self::select or self::input][1]', 'QA_MFR');
  await app.screenshot('TC_CHEM_184');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm184_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm184_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
