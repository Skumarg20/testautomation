// TC_SALE_162: Modify bill by changing quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-021 (Ajay row 21)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: create bill->modify quantity to another->save
//   - Needs: any trade
//   - Data: QA_Party_Debtor, QA_Item_GST5 (stock from purchase); the steps create a 129.00 bill and edit it to 215.00
// Expected:
//   - quantity should be updated along with invoice
// Destructive: yes
// spec-hash: 6c2614502b98cd2b
import { test, expect } from '../../lib/fixtures';

test('Modify bill by changing quantity → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → quantity should be updated along with invoice', { tag: ['@TC_SALE_162', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_162', verifiedOn: '2026-11-18', createsData: true });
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
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 3 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Rate 43
  await app.press('Control+a');
  await app.press('4');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Line amount 3 x 43 = 129.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"129.00")]');
  // Invoice Value 129.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"129.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the new bill (129.00, an amount only this case uses)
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
  // Today's bill 129.00 of QA_Party_Debtor is in the list
  await app.assertVisible('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="129.00"]])[1]');
  // Edit (pencil) on the 129.00 bill
  await app.click('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="129.00"]])[1]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Bill reopened with quantity 3
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // Qty cell of the QA_Item_GST5 line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  // Change quantity to 5
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Quantity is now 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"5.00")]');
  // Line amount 5 x 43 = 215.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"215.00")]');
  // Invoice Value 215.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"215.00")]');
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the modified bill
  await app.press('F10');
  // Toast: Sale Bill Updated Successfully!
  await app.waitText('Sale Bill Updated Successfully');
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // List shows the bill with the new amount 215.00
  await app.assertVisible('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="215.00"]])[1]');
  await app.screenshot('TC_SALE_162');
});
