// TC_CPUR_030: 'Free Quantity Required in Purchase' = Yes shows the Free column; No hides it
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Purchase Bill Settings icon -> Free Quantity Required in Purchase = Yes, then No (setting 189, default Yes)
//   - Manual steps: Create purchase bill and look at the item grid
//   - KB: careportal:307788#0 (Purchase Order), registry setting 189, crawl settings 'Free Quantity Required in Purchase = Yes'
// Expected:
//   - Yes: grid has a Free column after Qty; No: the Free column is not shown
// Destructive: yes
// spec-hash: c870924400d65a35
import { test, expect } from '../../lib/fixtures';

test('\'Free Quantity Required in Purchase\' = Yes shows the Free column; No hides it → in QA GST Chemist → Yes: grid has a Free column after Qty; No: the Free column is not sho…', { tag: ['@TC_CPUR_030', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_030', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Free Quantity Required in Purchase = Yes'] });
  // Precondition: Free Quantity Required in Purchase = Yes
  await app.ensureSetting('Free Quantity Required in Purchase = Yes', { optionalEnv: true });
  await app.setSetting('Free Quantity Required in Purchase = Yes');
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Yes: Free column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="free"]');
  await app.screenshot('TC_CPUR_030_yes');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.setSetting('Free Quantity Required in Purchase = No');
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // No: no Free column
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="free"]');
  await app.screenshot('TC_CPUR_030_no');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
