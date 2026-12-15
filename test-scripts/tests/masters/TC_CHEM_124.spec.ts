// TC_CHEM_124: Create a chemist item with a Schedule Drug value (Schedule H) and see it kept on the item
// Source: test-cases/trades/trade_chemist_pharma.yaml; this spec is the source, edit it here.
// Reviewer remark (TestCase_withRemark.xlsx, 11-Dec-2026): "It is checking only the Schedule Drug dropdown value but it
//   should be the item creation process" -> the test now creates the item, saves it and reads Schedule Drug on reopen.
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, schedule-h, masters
// Preconditions:
//   - Company QA Chemist (business type 5); user with Item Add / Modify / Delete rights
//   - Item QA_Itm124_TMP must not exist (the test deletes it at the end)
// Expected:
//   - Schedule Drug offers 6 values: No, Yes, Schedule G, Schedule H, Schedule H1, Schedule X
//   - The item saves; on reopen Schedule Drug = Schedule H
// Destructive: yes (creates and deletes QA_Itm124_TMP)
// spec-hash: 53623937353f044b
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

test('Create Chemist Item With Schedule Drug → Open Create Item In QA Chemist → Schedule Drug Lists No, Yes, Schedule G, Schedule H, Schedule H1, Schedule X → Fill Product, Unit, HSN, Tax Category, Company → Choose Schedule H → Save → Reopen QA_Itm124_TMP → Schedule Drug Is Schedule H', { tag: ['@TC_CHEM_124', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_124', createsData: true });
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
  // The Schedule Drug list has the 6 values
  await app.assertOptions('#scheduleDrugLinkid', 'No | Yes | Schedule G | Schedule H | Schedule H1 | Schedule X');
  await fillMandatoryItemFields(app, 'QA_Itm124_TMP');
  // Schedule Drug = Schedule H
  await app.select('#scheduleDrugLinkid', 'Schedule H');
  await app.assertValue('#scheduleDrugLinkid', 'Schedule H');
  // F10 Save
  await app.click('#btnSave');
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list: the item is listed; open it in Edit
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm124_TMP');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm124_TMP"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm124_TMP"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(3);
  // Schedule Drug = Schedule H on reopen
  await app.assertValue('#scheduleDrugLinkid', 'Schedule H');
  await app.screenshot('TC_CHEM_124');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: delete the test item
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm124_TMP');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm124_TMP"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm124_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm124_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
