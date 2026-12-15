// TC_GARM_130: Delete an item that has variant stock is refused
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: QA_Shirt with opening or purchase stock in variants
//   - Manual steps: Item List -> Delete on QA_Shirt
//   - KB: spec item-master-crud.md (live: delete refused with toast 'Opening Available In Main Store' for an item with opening)
// Expected:
//   - Delete refused with an error toast; item and variants unchanged
// Destructive: yes
// spec-hash: 864b6ff76e96bcb3
import { test, expect } from '../../lib/fixtures';

test('Delete an item that has variant stock is refused → in QA Garment → pick QA_Shirt → Delete refused with an error toast; item and variants unchanged', { tag: ['@TC_GARM_130', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_130', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Search QA_Shirt
  await app.fill('input[placeholder="Search here.."]', 'QA_Shirt');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]');
  // Select the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]', { note: 'Select the row' });
  // Delete on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.sleep(1.5);
  // Yes if the confirm is asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Not deleted
  await app.assertNoText('Record deleted successfully');
  await app.screenshot('TC_GARM_130');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.fill('input[placeholder="Search here.."]', '');
  await app.sleep(1);
  // Search QA_Shirt
  await app.fill('input[placeholder="Search here.."]', 'QA_Shirt');
  await app.sleep(2.5);
  // QA_Shirt still in the Item List
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
