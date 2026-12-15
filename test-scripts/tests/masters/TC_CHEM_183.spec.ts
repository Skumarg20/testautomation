// TC_CHEM_183: Retail pharmacy Create Item: Schedule Drug, Presc. Required, Storage Type, Color Type, TB Item saved
// Source: test-cases/trades/trade_chemist_pharma.yaml; this spec is the source, edit it here.
// Reviewer remark (TestCase_withRemark.xlsx, 11-Dec-2026): "Wrong Storage type value mentioned in the case; the correct
//   values are Normal, Costly, 8 Storage and 24 Storage" -> 'Cold Storage' does not exist. The test now checks the four
//   Storage Type values, saves 8° Storage and reads all five fields again on reopen.
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, masters, positive
// Preconditions:
//   - Company QA Chemist (business type 5, retail pharmacy); admin user
//   - Item QA_Itm183_TMP must not exist (the test deletes it at the end)
// Expected:
//   - Storage Type offers Normal, Costly, 8° Storage, 24° Storage
//   - Item saved; on edit Schedule Drug = Schedule H1, Presc. Required = Yes, Storage Type = 8° Storage,
//     Color Type = Red, TB Item = Tramadol
// Destructive: yes (creates and deletes QA_Itm183_TMP)
// spec-hash: 8c1377ed264175cc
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

test('Create Retail Pharmacy Item With Drug Fields → Open Create Item In QA Chemist → Storage Type Lists Normal, Costly, 8° Storage, 24° Storage → Fill Mandatory Fields → Schedule Drug Schedule H1 → Presc. Required Yes → Storage Type 8° Storage → Color Type Red → TB Item Tramadol → Save → Reopen QA_Itm183_TMP → All Five Values Kept', { tag: ['@TC_CHEM_183', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_183', createsData: true });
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
  // Storage Type values (reviewer: Normal, Costly, 8 Storage, 24 Storage)
  await app.assertOptions('#ItemType', 'Normal | Costly | 8° Storage | 24° Storage');
  await fillMandatoryItemFields(app, 'QA_Itm183_TMP');
  await app.select('#scheduleDrugLinkid', 'Schedule H1');
  await app.select('#PrescriptionRequired', 'Yes');
  await app.select('#ItemType', '8° Storage');
  await app.select('#txtcolortype', 'Red');
  await app.select('#tbitemtype', 'Tramadol');
  // F10 Save
  await app.click('#btnSave');
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list: the item is listed; open it in Edit
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm183_TMP');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm183_TMP"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm183_TMP"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(3);
  // All five values on reopen
  await app.assertValue('#scheduleDrugLinkid', 'Schedule H1');
  await app.assertValue('#PrescriptionRequired', 'Yes');
  await app.assertValue('#ItemType', '8° Storage');
  await app.assertValue('#txtcolortype', 'Red');
  await app.assertValue('#tbitemtype', 'Tramadol');
  await app.screenshot('TC_CHEM_183');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: delete the test item
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm183_TMP');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm183_TMP"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm183_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm183_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
