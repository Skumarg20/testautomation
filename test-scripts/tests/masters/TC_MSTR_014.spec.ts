// TC_MSTR_014: Change the Tax Category on an existing item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-10 (KB jira_vectordb.csv#990fb774, onedrive_processed_data.csv#01b0c227)
//   - Group: J08 Item master CRUD
// Expected:
//   - An Effective Date appears; it defaults to the current date and stays editable (per Jira). "Show Tax History" on the item form lists past rates (per GST-update doc). Exact UI UNVERIFIED
// Known issue: yes
// spec-hash: 2ac3b06f972b6fb7
import { test, expect } from '../../lib/fixtures';

test('Change the Tax Category on an existing item → in QA GST Billing General → An Effective Date appears; it defaults to the current date and stays…', { tag: ['@TC_MSTR_014', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_014', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  // Row QA_Item_GST5
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST5"]]//div[@col-id="Product"]');
  // Edit (pencil)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST5"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.sleep(3);
  // Current Tax Category
  await app.assertValue('#taxxCategory', 'GST Sale - 5%');
  // Change Tax Category
  await app.fill('#taxxCategory', 'GST Sale - 12');
  await app.sleep(2);
  // GST Sale - 12%
  await app.click('xpath=//*[@role="option"][normalize-space()="GST Sale - 12%"]');
  await app.sleep(2);
  // An 'Applicable From' window asks for the Effective From date
  await app.waitText('Applicable From');
  // Effective From is editable
  await app.assertEnabled('xpath=//ngb-modal-window//input[@id=\'fromDateFilter\']');
  await app.screenshot('TC_MSTR_014_effective');
  // Effective From defaults to today's date
  await app.assertValue('xpath=//ngb-modal-window//input[@id=\'fromDateFilter\']', '{today}');
  await app.cleanup(async () => {
    // × : cancel the change
    await app.click('xpath=//ngb-modal-window[contains(.,"Applicable From")]//button[contains(@class,"close")]', { insideModal: true });
    await app.sleep(2);
  });
  // Cancelled: back to 5%
  await app.assertValue('#taxxCategory', 'GST Sale - 5%');
  // View: Tax Change History
  await app.click('#btn-View');
  await app.waitText('Tax Change History');
  // History lists the current rate with its From Date
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Tax Change History")]//*[normalize-space()="GST Sale - 5%"]');
  await app.screenshot('TC_MSTR_014');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    // Close the item without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Close")][contains(normalize-space(.),"Esc")]', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
