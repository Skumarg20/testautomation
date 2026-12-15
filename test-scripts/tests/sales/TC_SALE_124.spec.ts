// TC_SALE_124: Check Free deal if Given In Decimals Amount Calculations
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-089 (Sale checklist row 89)
//   - Group: Discount and scheme
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Advance Setting > Free Quantity Required in Sale = Yes (set in the steps, back to No at the end); Free Quantity Required in Decimal = Always (as found); Basic Setting > Net Scheme = Yes (as found)
//   - Data: QA_Item_GST12 (S.Rate 100, Unit in Decimal off), QA_Party_Debtor
// Expected:
//   - Fractional free on a non-decimal item asks Net Scheme Allowed ?
//   - No: free truncated to the whole number (1.5 -> 1.00), amount unchanged (300.00)
//   - Yes: free stays 1.50 and the fraction is valued as scheme discount (0.5 x 100 = 50.00), Invoice Value 250.00
// Destructive: yes
// spec-hash: 24c64d6a8da2dc71
import { test, expect } from '../../lib/fixtures';

test('Check Free deal if Given In Decimals Amount Calculations → in QA Mobile Trade → go to /dashboard → open Sale Bill → Fractional free on a non-decimal item asks Net Scheme Allowed ?', { tag: ['@TC_SALE_124', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_124', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Free Quantity Required in Decimal = Always', 'Net Scheme = Yes'] });
  // Precondition: Free Quantity Required in Decimal = Always
  await app.ensureSetting('Free Quantity Required in Decimal = Always', { optionalEnv: true });
  // Precondition: Net Scheme = Yes
  await app.ensureSetting('Net Scheme = Yes', { optionalEnv: true });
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
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = Always (as found)
  await app.select('#freeQuantityRequiredinDecimal', 'Always');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'Always');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close; the Free column shows on the next new bill
  await app.closeForm();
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
  // Pick QA_Item_GST12 (not a decimal-unit item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 (not a decimal-unit item)' });
  await app.sleep(1.5);
  // Quantity 3
  await app.press('Control+a');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Free 1.5 (decimal)
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  // Decimal free on a non-decimal item asks 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // Answer No
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="No"]', { insideModal: true });
  await app.sleep(2);
  // No: the free quantity is cut to the whole number 1.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.00")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"300.00")]');
  // No: Invoice Value 3 x 100 = 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"300.00")]');
  // Back to the Free cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="free"]');
  // Free 1.5 again
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  await app.waitText('Net Scheme Allowed');
  // Answer Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Yes: free stays 1.50
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.50")]');
  // Discount Info shows a Scheme amount
  await app.assertText('Scheme.');
  // Scheme value of the 0.5 fraction = 0.5 x 100 = 50.00
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"50.00")]');
  // Invoice Value 300 - 50 = 250.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"250.00")]');
  await app.screenshot('TC_SALE_124');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale back to No (as found)
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close without saving
  await app.closeForm();
});
