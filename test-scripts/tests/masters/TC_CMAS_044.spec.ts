// TC_CMAS_044: Delete a Sale Type used on an item or bill is refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft, no steps; written by hand from the KB - this spec is the source)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: Sale Type set as tax category of an item (the test creates QA_ST044_{now} and item QA_ST044_Itm_{now}, removes both)
//   - Manual steps: Sale list -> that type -> Del -> Yes
// Expected:
//   - Deletion refused; the type stays in the list
// Open question (case): the KB has only the success message 'Sale Type deleted successfully !' and the delete procedure;
//   no usage check or refusal message for a Sale/Purchase Type delete was found (re-checked)
// Sources: KB ledger-and-account-masters.md#4-12, usp_SaleTypeMasterDelete; specs copied: masters/TC_CMAS_039 (verified
//   2026-11-19: Sale Master create, IGST 18, item Tax Category picks the new sale type), TC_MSTR_002 (verified: Create Item)
import { test, expect } from '../../lib/fixtures';

test('Delete a Sale Type used on an item → QA GST Chemist → create Sale Type QA_ST044_ (IGST 18) → create item QA_ST044_Itm_ with that Tax Category → Sale list → Delete QA_ST044_ → Yes → delete refused, type still listed', { tag: ['@TC_CMAS_044', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'KB has no usage check / refusal message for deleting a used Sale Type (case open question; only "Sale Type deleted successfully !" is known): the expected refusal is not established');
  app.meta({ id: 'TC_CMAS_044', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Master > Accounts Master > Sale -> Create
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Sale', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Sale"]', { insideModal: true });
  await app.waitText('Sale Master');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Sale Master');
  await app.sleep(1.5);
  await app.fill('#txtSaleType', 'QA_ST044_{now}');
  await app.click('xpath=//label[@for="Taxability1"]');
  await app.click('#txtigst');
  await app.press('Control+a');
  await app.press('1');
  await app.press('8');
  await app.press('Tab');
  await app.assertValue('#txtcgst', '9.00');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Item QA_ST044_Itm_ with Tax Category = the new sale type
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(2);
  await app.fill('#txtProduct', 'QA_ST044_Itm_{now}');
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.assertVisible('#hsn:focus');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.assertValue('#hsn', '12345678');
  await app.assertVisible('#taxxCategory:focus');
  await app.fill('#taxxCategory', 'QA_ST044_{now}');
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#taxxCategory', 'QA_ST044_{now}');
  await app.assertVisible('#txtcompName:focus');
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertValue('#txtcompName', 'Others');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  // Sale list -> Delete the used sale type
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', 'Sale', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Sale"]', { insideModal: true });
  await app.waitText('Sale Master');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_ST044_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_ST044_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Refused: no success message and the type stays in the list
  await app.assertNoText('Sale Type deleted successfully');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_ST044_{now}"]]');
  await app.screenshot('TC_CMAS_044');
  await app.cleanup(async () => {
    // Delete the item first, then the sale type
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_ST044_Itm_{now}');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_ST044_Itm_{now}"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_ST044_Itm_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.hover('#lft-dropdown');
    await app.fill('input[placeholder="Type to search"]', 'Sale', { insideModal: true });
    await app.sleep(1.5);
    await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Sale"]', { insideModal: true });
    await app.waitText('Sale Master');
    await app.sleep(2);
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_ST044_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
