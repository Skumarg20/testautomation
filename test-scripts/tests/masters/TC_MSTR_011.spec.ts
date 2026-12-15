// TC_MSTR_011: Create a new Company (brand) inline from the Company field and use it on the item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-08 (KB vimeo_transcripts_hinglish_english.csv#59824a8e (transcript; mechanics UNVERIFIED))
//   - Group: J08 Item master CRUD
// Expected:
//   - Company can be created from within Create Item ("Click on Create"); the new brand is then selectable
// Destructive: yes
// spec-hash: 4a129bfb2b025b3e
import { test, expect } from '../../lib/fixtures';

test('Create a new Company (brand) inline from the Company field and use it on the it… → in QA GST Billing General → Company can be created from within Create Item ("Click on Create"); t…', { tag: ['@TC_MSTR_011', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_011', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Precondition (runner restores)
  await app.setSetting('Agency Master = Yes');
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
  await app.fill('#txtProduct', 'QA_Itm011_{now}');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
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
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take first HSN
  await app.press('Enter');
  await app.sleep(1.5);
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
  await app.click('#txtcompName');
  await app.press('Control+A');
  // New brand name
  await app.fill('#txtcompName', 'QA_Ag011_{now}');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  // Create in Select Agency
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Create")]', { insideModal: true, note: 'Create in Select Agency' });
  await app.waitText('Create Company');
  await app.sleep(1.5);
  // Name carried over
  await app.assertValue('#txtCName', 'QA_Ag011_{now}', { optional: true });
  await app.fill('#txtCName', 'QA_Ag011_{now}', { insideModal: true });
  // Save the company
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Company field shows the new brand
  await app.assertValue('#txtcompName', 'QA_Ag011_{now}');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks opening stock' });
  await app.screenshot('TC_MSTR_011');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm011_{now}');
  await app.sleep(3);
  // Item listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm011_{now}"]]');
  // Company column = new brand
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm011_{now}"]][.//div[normalize-space()="QA_Ag011_{now}"]]');
  await app.cleanup(async () => {
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm011_{now}"]]', { optional: true });
    // Clean-up delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm011_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
