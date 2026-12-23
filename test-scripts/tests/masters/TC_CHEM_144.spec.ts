// TC_CHEM_144: Item Prescription Required = Yes is saved and shown on the item
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:chemist, trade:pharma, prescription, masters, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Item > Create -> Prescription Required = Yes -> Save -> reopen
//   - KB: lookup type 1298 'Prescription Required' (1 No, 2 Yes)
//   - Open question: does Prescription Required = Yes force a prescription / doctor on the sale bill
// Expected:
//   - Value Yes is kept on reopen
// Destructive: yes
// spec-hash: a5eb9f3370e726bd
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

test('Item Prescription Required = Yes is saved and shown on the item → in QA Chemist → pick QA_Itm144_TMP → save → pick QA_Itm144 → Value Yes is kept on reopen', { tag: ['@TC_CHEM_144', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_144', createsData: true });
  await app.useCompany('QA Chemist');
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
  await fillMandatoryItemFields(app, 'QA_Itm144_TMP');
  // Prescription Required = Yes
  await app.select('[formcontrolname="PrescriptionRequired"]', 'Yes');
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
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm144');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm144_TMP"]]');
  // Edit
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm144_TMP"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(3);
  // Prescription Required = Yes on reopen
  await app.assertValue('[formcontrolname="PrescriptionRequired"]', 'Yes');
  await app.screenshot('TC_CHEM_144');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm144_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm144_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm144_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm144_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
