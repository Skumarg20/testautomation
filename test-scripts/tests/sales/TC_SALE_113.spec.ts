// TC_SALE_113: Verify if bill discount percentage and Amount both is working properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-021 (Sale checklist row 21)
//   - Group: Discount and scheme
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure > Ask Bill Discount in Amount (Sale) ticked in the steps and unticked at the end (off as found)
//   - Data: QA_Item_GST12 (S.Rate 100, stock), QA_Party_Debtor
// Expected:
//   - Bill Discount % calculates the amount (5% of 200 = 10, Invoice Value 190.00)
//   - Bill Disc. Amt. typed directly is used as the discount (30 -> Total Disc. 30.00, Invoice Value 170.00)
// Destructive: yes
// spec-hash: 0758a260e84ca644
import { test, expect } from '../../lib/fixtures';

test('Verify if bill discount percentage and Amount both is working properly or not → in QA Mobile Trade → go to /dashboard → Bill Discount % calculates the amount (5% of 200 = 10, Invoice Value…', { tag: ['@TC_SALE_113', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_113', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade');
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
  // Quantity 2 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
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
  // Bill Disc. Amt. field now shown next to Bill Discount %
  await app.assertVisible('[formcontrolname="billDiscountInAmount"]');
  // Bill Discount %
  await app.click('[formcontrolname="billDiscountInPercent"]');
  // Bill Discount 5%
  await app.press('Control+a');
  await app.press('5');
  await app.press('Tab');
  await app.sleep(2);
  // 5% of 200 = 10 shown in Bill Disc. Amt.
  await app.assertValue('[formcontrolname="billDiscountInAmount"]', '10');
  // Total Disc. 10.00
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"10.00")]');
  // Invoice Value 200 - 10 = 190
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"190.00")]');
  // Clear the % again
  await app.click('[formcontrolname="billDiscountInPercent"]');
  // Bill Discount 0%
  await app.press('Control+a');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Back to 200.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"200.00")]');
  // Bill Disc. Amt.
  await app.click('[formcontrolname="billDiscountInAmount"]');
  // Bill discount amount 30
  await app.press('Control+a');
  await app.press('3');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Total Disc. 30.00
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"30.00")]');
  // Invoice Value 200 - 30 = 170
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"170.00")]');
  await app.screenshot('TC_SALE_113');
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
  // Untick 'Ask Bill Discount in Amount' again (restore)
  await app.click('#saleBillDiscountInAmount', { insideModal: true });
  // State after the click
  await app.assertVisible('#saleBillDiscountInAmount:not(:checked)');
  // Save the Configure window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.click('xpath=//control-room//button[contains(@class,"itemcontrolClose")]');
  await app.sleep(2);
  // Close without saving
  await app.closeForm();
});
