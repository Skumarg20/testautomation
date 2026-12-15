// TC_MSTR_020: Save an item with no unit selected (regression)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-13c (KB jira_vectordb.csv#a3031fae, support_tickets_vectordb.csv#4783b004)
//   - Group: J08 Item master CRUD
// Expected:
//   - Reported defect MB-036985: item saved with no error or alert and bad data reached reports. Expected (correct) behaviour: save blocked. Confirm whether fixed; record as a KNOWN DEFECT candidate
// Destructive: yes
// spec-hash: 37f4e0b64b9878c8
import { test, expect } from '../../lib/fixtures';

test('Save an item with no unit selected (regression) → in QA Billing General → pick QA_Itm020_NoUnit → pick QA_Itm020 → Reported defect MB-036985: item saved with no error or alert and bad…', { tag: ['@TC_MSTR_020', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_020', createsData: true });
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
  await app.fill('#txtProduct', 'QA_Itm020_NoUnit');
  await app.click('#hsn');
  await app.press('Space');
  await app.sleep(2);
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
  await app.click('#btnSave');
  await app.sleep(2);
  await app.waitText('Unit required');
  // Unit flagged
  await app.assertVisible('xpath=//input[@id="unit"][contains(@class,"ng-invalid")]');
  await app.assertNoText('Record saved successfully');
  await app.screenshot('TC_MSTR_020');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Itm020');
  await app.sleep(3);
  // Not saved
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm020_NoUnit"]]');
  await app.cleanup(async () => {
    // Clean-up: item list
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Itm020_NoUnit');
    await app.sleep(3);
    // Click the row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm020_NoUnit"]]', { optional: true });
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm020_NoUnit"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Itm020_NoUnit"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
