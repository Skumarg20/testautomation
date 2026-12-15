// TC_MSTR_040: Item created in company A must not appear in company B's Item List
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-24 (n/a)
//   - Group: J08 Item master CRUD
// Expected:
//   - UNVERIFIED; needs a second company with a known item (see auth.md CO-07, Q8). Test idea: API list with company B context
// Destructive: yes
// spec-hash: 6f555d92b8d6853b
import { test, expect } from '../../lib/fixtures';

test('Item created in company A must not appear in company B\'s Item List → in QA Billing General → save → in QA Grocery → UNVERIFIED; needs a second company with a known item (see auth.md CO…', { tag: ['@TC_MSTR_040', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_040', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtProduct', 'QA_Itm040_OnlyA');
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
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm040_OnlyA');
  await app.sleep(3);
  // Company A lists the item
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm040_OnlyA"]]');
  // Switch to company B
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm040_OnlyA');
  await app.sleep(3);
  // Company B: not in Item List
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm040_OnlyA"]]');
  await app.screenshot('TC_MSTR_040_B');
  // New sale bill in B
  await app.press('Alt+N');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { optional: true, insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Type the item name
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('m');
  await app.press('0');
  await app.press('4');
  await app.press('0');
  await app.press('_');
  await app.press('O');
  await app.press('n');
  await app.press('l');
  await app.press('y');
  await app.press('A');
  await app.sleep(2);
  // Not offered on B's sale bill
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Itm040_OnlyA"]');
  await app.press('Escape');
  // Leave bill unsaved
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Back to A
    await app.useCompany('QA Billing General');
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm040_OnlyA');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm040_OnlyA"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm040_OnlyA"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm040_OnlyA"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
