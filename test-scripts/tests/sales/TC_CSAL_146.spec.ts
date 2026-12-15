// TC_CSAL_146: F3 on a bill in the list opens it; Alt+F10 on a product shows the bill's net profit
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, list, keyboard, profit, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> highlight bill -> F3 -> Alt+F10 on product
//   - KB: careportal:308010
// Expected:
//   - Bill opens in view; net profit of the bill is displayed
// Destructive: yes
// spec-hash: 68e5be5b4047337c
import { test, expect } from '../../lib/fixtures';

test('F3 on a bill in the list opens it; Alt+F10 on a product shows the bill\'s net pr… → in QA Mobile Trade → go to /dashboard → open Sale Bill → Bill opens in view; net profit of the bill is displayed', { tag: ['@TC_CSAL_146', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_146', verifiedOn: '2026-11-19', createsData: true });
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
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate 117
  await app.press('Control+a');
  await app.press('1');
  await app.press('1');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Invoice Value 117.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"117.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Highlight today's 117.00 bill (amount only this case uses)
  await app.click('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][contains(.,"117.00")]])[1]');
  await app.sleep(1);
  // F3 on the highlighted bill
  await app.press('F3');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // The bill opens
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1][contains(.,"QA_Item_GST12")]');
  // The opened bill is the 117.00 bill
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"117.00")]');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Alt+F10 on the product
  await app.press('Alt+F10');
  await app.sleep(2);
  // Details window with Net Profit
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Net Profit")]');
  // Value 117 (the bill's sale value)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Value") and contains(.,"117")]');
  await app.screenshot('TC_CSAL_146');
  // Close the Details window
  await app.press('Escape');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
