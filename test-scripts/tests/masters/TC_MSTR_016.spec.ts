// TC_MSTR_016: Delete an item that has transactions
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-12 (KB careportal_enriched_v5.csv#88f4cfd3; jira_vectordb.csv#87a67294 (MB-030141: false "item is used" report))
//   - Group: J08 Item master CRUD
// Expected:
//   - Item is NOT deleted. The exact refusal text is UNVERIFIED (a Jira ticket quotes "item is used")
// Destructive: yes
// spec-hash: 324d26972c62e32e
import { test, expect } from '../../lib/fixtures';

test('Delete an item that has transactions → in QA Billing General → pick QA_Item_GST12 → Item is NOT deleted. The exact refusal text is UNVERIFIED (a Jira tic…', { tag: ['@TC_MSTR_016', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_016', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // Select the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]', { note: 'Select the row' });
  // Delete on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.sleep(1.5);
  // Yes if the confirm is asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Not deleted
  await app.assertNoText('Record deleted successfully');
  await app.screenshot('TC_MSTR_016');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.fill('input[placeholder="Search here.."]', '');
  await app.sleep(1);
  // Search QA_Item_GST12
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  // QA_Item_GST12 still in the Item List
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
