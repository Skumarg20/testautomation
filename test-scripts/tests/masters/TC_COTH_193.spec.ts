// TC_COTH_193: Daily flow 22: an item with transactions cannot be deleted; one without can
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, e2e, delete, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: QA-E2E item used in bills; a second unused test item
//   - Open question: re-checked KB (code) - item delete checks bill detail tables but the message is not quoted.
//   - KB: MobileItem/ItemDeletion, Item/deleteItemMobile (usp_mob_ItemDelete reads bill details) (re-checked)
// Expected:
//   - Used item: delete is refused; unused item: deleted after confirmation
// Destructive: yes
// spec-hash: b2693810f9bbbff4
import { test, expect } from '../../lib/fixtures';

test('Daily flow 22: an item with transactions cannot be deleted; one without can → in QA GST Billing General → save → Used item: delete is refused; unused item: deleted after confirmation', { tag: ['@TC_COTH_193', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_193', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // Product
  await app.fill('#txtProduct', 'QA_Del193_TMP');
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
  // Unit in Decimal
  await app.press('Enter');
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
  await app.assertValue('#txtcompName', 'Others');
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
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // Delete used item
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Used item not deleted
  await app.assertNoText('Record deleted successfully');
  await app.screenshot('TC_COTH_193_used');
  await app.press('Escape', { optional: true });
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Used item still listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  await app.fill('input[placeholder="Search here.."]', 'QA_Del193');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Record deleted successfully');
  await app.sleep(3);
  // Unused item gone
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]');
  await app.screenshot('TC_COTH_193');
  await app.cleanup(async () => {
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Del193_TMP');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Del193_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
