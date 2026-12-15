// TC_INV_018: Create an item with Packing, Unit 1st, Unit in Decimal, HSN/SAC and Tax Category set
// Source YAML: test-cases/library/inventory.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: inventory   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/inventory.md IN-03 (KB careportal_enriched_v5.csv#7e11d1c2)
//   - Group: J13 Inventory stock movement
// Expected:
//   - Item saved. Tax Category decides the GST rate applied to the item. Specific rate for a category UNVERIFIED
// Destructive: yes
// spec-hash: 3c765ed4b8d9af16
import { test, expect } from '../../lib/fixtures';

test('Create an item with Packing, Unit 1st, Unit in Decimal, HSN/SAC and Tax Categor… → in QA GST Computer Hardware → save → Item saved. Tax Category decides the GST rate applied to the item. Sp…', { tag: ['@TC_INV_018', '@p2', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_018', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_Itm018_TMP');
  // Packing 1x10
  await app.fill('#txtPacking', '1x10');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit in Decimal = Yes
  await app.select('#deciaml', 'Yes');
  await app.sleep(1);
  // HSN/SAC
  await app.click('#hsn');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  // Tax Category: GST Sale - 12%
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Company: Others
  await app.assertValue('#txtcompName', 'Others');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  await app.screenshot('TC_INV_018');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm018');
  await app.sleep(3);
  // Item appears in the Item List with packing 1x10
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm018_TMP"]][.//div[@col-id="packing"][normalize-space()="1x10"]]');
  await app.cleanup(async () => {
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm018_TMP"]]');
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm018_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm018_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
