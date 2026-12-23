// TC_MSTR_002: Create an item with only the mandatory fields (Product, Unit 1st, HSN/SAC, Tax Category, Company) and Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-02 (KB vimeo_transcripts_hinglish_english.csv#cfb7a4f2, careportal_enriched_v5.csv#2ad671cf)
//   - Group: J08 Item master CRUD
// Expected:
//   - Item is saved: the app asks Do you want to add item Opening (no separate saved message); after No the item appears in the Item List
// Destructive: yes
// spec-hash: 9709a8488aee1bc6
import { test, expect } from '../../lib/fixtures';

test('Create an item with only the mandatory fields (Product, Unit 1st, HSN/SAC, Tax… → in QA GST Garment → pick QA_Itm002_TMP → save → Item is saved: the app asks Do you want to add item Opening (no separ…', { tag: ['@TC_MSTR_002', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_002', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Garment');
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
  await app.fill('#txtProduct', 'QA_Itm002_TMP');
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
  // Company: Others
  await app.assertValue('#txtcompName', 'Others');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  await app.screenshot('TC_MSTR_002');
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm002');
  await app.sleep(3);
  // Item appears in the Item List
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm002_TMP"]]');
  await app.cleanup(async () => {
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm002_TMP"]]');
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm002_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm002_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
