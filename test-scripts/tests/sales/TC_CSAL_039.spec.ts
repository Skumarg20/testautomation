// TC_CSAL_039: Bill discount in amount mode when 'Ask Bill Discount in Amount' = Yes
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, discount, passed
// Preconditions:
//   - Settings: Ask Bill Discount & Item Discount on Billing > Bill Discount ticked, Ask Bill Discount in Amount = Yes
//   - KB: careportal:308988; registry 291 saleBillDiscountInAmount
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure > Ask Bill Discount in Amount (Sale): ticked in the steps, unticked again at the end (as found)
// Expected:
//   - With Yes a Bill Disc. Amt. field is shown and the discount is typed in rupees (90 on 900 -> Invoice 810.00); with No only Bill Discount % is shown and the amount is calculated (10% of 900 = 90.00)
// Destructive: yes
// spec-hash: 8a69b133419af9f9
import { test, expect } from '../../lib/fixtures';

test('Bill discount in amount mode when \'Ask Bill Discount in Amount\' = Yes → in QA Mobile Trade → go to /dashboard → open Sale Bill → With Yes a Bill Disc. Amt. field is shown and the discount is typed i…', { tag: ['@TC_CSAL_039', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_039', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Ask Bill Discount in Amount = Yes'] });
  // Precondition: Ask Bill Discount in Amount = Yes
  await app.ensureSetting('Ask Bill Discount in Amount = Yes', { optionalEnv: true });
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 9 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('9');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // 9 x 100 = 900.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"900.00")]');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  // Configure of 'Ask Bill Discount & Item Discount on Billing'
  await app.click('xpath=(//button[normalize-space(.)="Configure"])[1]');
  await app.waitText('Ask Bill Discount in Amount');
  // Let the window load the saved ticks
  await app.sleep(2);
  // State before the click
  await app.assertVisible('#saleBillDiscountInAmount:not(:checked)');
  // Tick 'Ask Bill Discount in Amount' for Sale (it is off as found)
  await app.click('#saleBillDiscountInAmount', { insideModal: true });
  // State after the click
  await app.assertVisible('#saleBillDiscountInAmount:checked');
  // Save the Configure window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.click('xpath=//control-room//button[contains(@class,"itemcontrolClose")]');
  await app.sleep(2);
  // Yes: Bill Disc. Amt. field shown (rupees)
  await app.assertVisible('[formcontrolname="billDiscountInAmount"]');
  // Bill Disc. Amt.
  await app.click('[formcontrolname="billDiscountInAmount"]');
  // Type 90 rupees
  await app.press('Control+a');
  await app.press('9');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Total Disc. 90.00 (typed as rupees)
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"90.00")]');
  // Invoice Value 900 - 90 = 810.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"810.00")]');
  await app.click('[formcontrolname="billDiscountInAmount"]');
  // Clear the amount
  await app.press('Control+a');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Back to 900.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"900.00")]');
  await app.screenshot('TC_CSAL_039_amount');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  // Configure of 'Ask Bill Discount & Item Discount on Billing'
  await app.click('xpath=(//button[normalize-space(.)="Configure"])[1]');
  await app.waitText('Ask Bill Discount in Amount');
  // Let the window load the saved ticks
  await app.sleep(2);
  // State before the click
  await app.assertVisible('#saleBillDiscountInAmount:checked');
  // Untick 'Ask Bill Discount in Amount' (back to No, as found)
  await app.click('#saleBillDiscountInAmount', { insideModal: true });
  // State after the click
  await app.assertVisible('#saleBillDiscountInAmount:not(:checked)');
  // Save the Configure window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.click('xpath=//control-room//button[contains(@class,"itemcontrolClose")]');
  await app.sleep(2);
  // No: the amount field is gone, only Bill Discount %
  await app.assertNotVisible('[formcontrolname="billDiscountInAmount"]');
  // Bill Discount %
  await app.click('[formcontrolname="billDiscountInPercent"]');
  // 10%
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // 10% of 900 = 90.00 calculated
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"90.00")]');
  // Invoice Value 810.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"810.00")]');
  await app.screenshot('TC_CSAL_039');
  // Close without saving
  await app.closeForm();
});
