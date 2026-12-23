// TC_CSAL_023: Free column is hidden when 'Free Quantity Required in Sale' = No
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, passed
// Preconditions:
//   - Settings: Sale Bill window > Settings > Advance Settings > Free Quantity Required in Sale = No, then Yes
//   - KB: careportal:296580, careportal:307765 (same for Sale Order)
//   - Setting: Free Quantity Required in Sale on the sale bill Settings panel > Advance Setting (#freeQtyConditionOnSale); the steps set No, then Yes, then back to No (its value before the case)
// Expected:
//   - No: Free column not shown in Sale Bill and Sale Order grid
//   - Yes: Free column shown
// Destructive: yes
// spec-hash: 0f3a72413f2123dd
import { test, expect } from '../../lib/fixtures';

test('Free column is hidden when \'Free Quantity Required in Sale\' = No → in QA Billing General → No: Free column not shown in Sale Bill and Sale Order grid', { tag: ['@TC_CSAL_023', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_023', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Free Quantity Required in Sale = No'] });
  // Precondition: Free Quantity Required in Sale = No
  await app.ensureSetting('Free Quantity Required in Sale = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // No: no Free column in the grid
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="free"]');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Yes: Free column shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="free"]');
  await app.screenshot('TC_CSAL_023');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
});
