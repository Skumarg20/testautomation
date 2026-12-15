// TC_MSTR_027: Special characters and unicode in Product name (&, /, ', ", Hindi text)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-15b (n/a)
//   - Group: J08 Item master CRUD
// Expected:
//   - Saves and displays unchanged. UNVERIFIED
// Destructive: yes
// spec-hash: 9722475b15dde338
import { test, expect } from '../../lib/fixtures';

test('Special characters and unicode in Product name (&, /, \', ", Hindi text) → in QA Billing General → pick QA_027 → save → Saves and displays unchanged. UNVERIFIED', { tag: ['@TC_MSTR_027', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_027', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product
  await app.fill('#txtProduct', 'QA_027 & Co/1\'s "A"');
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
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Hindi Product name
  await app.fill('#txtProduct', 'QA_027-दवा');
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
  // Saved: asks whether to add opening stock
  await app.waitText('Do you want to add item Opening', { note: 'Saved: asks whether to add opening stock' });
  // No opening stock
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_027');
  await app.sleep(3);
  // Special characters stored exactly (no &amp;)
  await app.assertText('QA_027 & Co/1\'s "A"');
  // Hindi name listed exactly as typed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_027-दवा"]]');
  await app.assertNoText('&amp;');
  await app.screenshot('TC_MSTR_027_list');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_027-दवा"]]');
  // Modify the Hindi item
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_027-दवा');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Item list (clean-up)
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_027');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][contains(normalize-space(),"QA_027 & Co/1")]]', { optional: true });
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][contains(normalize-space(),"QA_027 & Co/1")]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
    // Item list (clean-up)
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_027');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_027-दवा"]]', { optional: true });
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_027-दवा"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
