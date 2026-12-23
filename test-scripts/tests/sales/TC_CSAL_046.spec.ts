// TC_CSAL_046: Bill discount amount larger than the bill value is refused and reset
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, discount, negative, boundary, passed
// Preconditions:
//   - Settings: Ask Bill Discount in Amount = Yes
//   - Data: bill value 500
//   - Manual steps: Sale > Bill -> item worth 500 -> Tab -> bill discount amount 600
//   - KB: sales-purchase/06 CALC-009 ('amount mode rejects amounts above amountForBillDisc (sale: also resets)')
//   - Setting: Configure > Ask Bill Discount in Amount (Sale) ticked in the steps, unticked at the end (as found)
// Expected:
//   - Amount 600 is not accepted; the bill discount goes back to 0; 500 (equal) is accepted
// Destructive: yes
// spec-hash: 6021ea6128e4e337
import { test, expect } from '../../lib/fixtures';

test('Bill discount amount larger than the bill value is refused and reset → in QA Mobile Trade → go to /dashboard → open Sale Bill → Amount 600 is not accepted; the bill discount goes back to 0; 500 (eq…', { tag: ['@TC_CSAL_046', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_046', verifiedOn: '2026-11-18', createsData: true });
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
  // Quantity 5 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // 5 x 100 = 500.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"500.00")]');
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
  // Bill Disc. Amt.
  await app.click('[formcontrolname="billDiscountInAmount"]');
  // Bill discount amount 600 (more than the bill)
  await app.press('Control+a');
  await app.press('6');
  await app.press('0');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2.5);
  await app.screenshot('TC_CSAL_046_600');
  // 600 is refused: the amount goes back to 0.00
  await app.assertValue('[formcontrolname="billDiscountInAmount"]', '0.00');
  // Invoice Value stays 500.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"500.00")]');
  await app.click('[formcontrolname="billDiscountInAmount"]');
  // Bill discount amount 500 (equal to the bill)
  await app.press('Control+a');
  await app.press('5');
  await app.press('0');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2.5);
  // 500 accepted: Total Disc. 500.00
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"500.00")]');
  // Invoice Value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"0.00")]');
  await app.screenshot('TC_CSAL_046');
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
  // Close without saving
  await app.closeForm();
});
