// TC_SALE_027: Modify saved bill quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-109 (Ajay row 109)
//   - Group: Stock effect
//   - Manual steps: Reopen bill → change quantity
//   - Needs: any trade
//   - Data: QA_Party_Debtor, QA_Item_GST5 (stock from purchase); the steps create a 111.00 bill and edit it to 148.00
// Expected:
//   - Stock and invoice should update correctly: after editing qty 3 -> 4 the invoice is 148.00 (4 x 37) and QA_Item_GST5 stock is 4 lower than before the bill
// Destructive: yes
// spec-hash: 711191940addcb3c
import { test, expect } from '../../lib/fixtures';

test('Modify saved bill quantity → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → Stock and invoice should update correctly: after editing qty 3 -> 4 t…', { tag: ['@TC_SALE_027', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_027', verifiedOn: '2026-11-19', createsData: true });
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
  // Remember QA_Item_GST5 stock before the bill
  await app.readValue('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock0', { note: 'Remember QA_Item_GST5 stock before the bill' });
  // Pick QA_Item_GST5 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 3 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Rate 37
  await app.press('Control+a');
  await app.press('3');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Line amount 3 x 37 = 111.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"111.00")]');
  // Invoice Value 111.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"111.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the new bill (111.00, an amount only this case uses)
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
  // Today's bill 111.00 of QA_Party_Debtor is in the list
  await app.assertVisible('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="111.00"]])[1]');
  // Edit (pencil) on the 111.00 bill
  await app.click('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="111.00"]])[1]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Bill reopened with quantity 3
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // Qty cell of the QA_Item_GST5 line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  // Change quantity to 4
  await app.press('Control+a');
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Quantity is now 4
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  // Line amount 4 x 37 = 148.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"148.00")]');
  // Invoice Value 148.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"148.00")]');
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
  // List shows the bill with the new amount 148.00
  await app.assertVisible('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][normalize-space(translate(.," ",""))="148.00"]])[1]');
  await app.screenshot('TC_SALE_027');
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
  // Open Select Item to see stock
  await app.press('Enter', { note: 'Open Select Item to see stock' });
  await app.waitText('QA_Item_GST5');
  await app.sleep(1);
  // QA_Item_GST5 stock is now 4 lower than before the bill (3 sold, then +1 on edit)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(translate(.," ",""))="{ctx.stock0-4}"]', { note: 'QA_Item_GST5 stock is now 4 lower than before the bill (3 sold, then +1 on edit)' });
  await app.screenshot('TC_SALE_027_stock');
  await app.press('Escape');
  // Close without saving
  await app.closeForm();
});
