// TC_SALE_292: Delete + MOP
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-184 (Ajay row 184)
//   - Group: Payment (MOP)
//   - Manual steps: Delete paid bill
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Mode of Payment Required ? set to Yes in the steps and back to No (as found)
//   - Data: QA_Item_GST5 (S.Rate 50), QA_Party_Debtor (balance 1,700.00 Dr), Cash Account balance 50.00 Dr (cash bill 0000006), Google Pay with no balance; the steps create and delete one bill
// Expected:
//   - Deleting a paid (MOP) bill removes the bill and reverses its payment entries: Cash Account and Google Pay return to their earlier balances; the party balance is unchanged
// Destructive: yes
// spec-hash: efdd4b1609b4d572
import { test, expect } from '../../lib/fixtures';

test('Delete + MOP → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → pick QA_Party_Debtor → Deleting a paid (MOP) bill removes the bill and reverses its payment…', { tag: ['@TC_SALE_292', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_292', verifiedOn: '2026-11-18', createsData: true });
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
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting', { insideModal: true });
  // Mode of Payment Required ? = Yes
  await app.select('#txtisModeofPayment', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtisModeofPayment', 'Yes');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close; MOP applies to the next bill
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
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 in the Select Item window' });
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
  // Bill of 2 x 50 = 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"100.00")]');
  // F10: goes to Bill Discount
  await app.press('F10');
  await app.sleep(1.5);
  // F10: save opens Mode Of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.waitText('Google Pay');
  // Cursor on Cash Account amount
  await app.assertVisible('#txt-amount-0:focus');
  // Cash Account 60
  await app.press('Control+a');
  await app.press('6');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Skip remarks
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Google Pay amount
  await app.assertVisible('#txt-amount-1:focus');
  // Google Pay 40
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Balance Amount 0.00: 60 + 40 covers the bill
  await app.assertValue('#BalanceAdjusted', '0.00', { note: 'Balance Amount 0.00: 60 + 40 covers the bill' });
  // SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="SAVE"]', { insideModal: true });
  // Bill saved; print window opens
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // New bill 100.00 for QA_Party_Debtor shows status Paid
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][contains(.,"Paid") and not(contains(.,"UnPaid"))] and .//div[@col-id][contains(.,"100.00")]]');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+L opens Ledger Master
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('placeholder=Search here..', 'Cash Account');
  await app.sleep(2.5);
  // Before delete: Cash Account 110.00 Dr
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="Cash Account"]]//div[@col-id][contains(normalize-space(.),"110.00 Dr")]');
  await app.fill('placeholder=Search here..', 'Google Pay');
  await app.sleep(2.5);
  // Before delete: Google Pay 40.00 Dr
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="Google Pay"]]//div[@col-id][contains(normalize-space(.),"40.00 Dr")]');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Three-dot menu of the paid 100.00 bill
  await app.click('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][contains(.,"Paid") and not(contains(.,"UnPaid"))] and .//div[@col-id][contains(.,"100.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  // Delete
  await app.click('xpath=(//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][contains(.,"Paid") and not(contains(.,"UnPaid"))] and .//div[@col-id][contains(.,"100.00")]])[1]//a[contains(normalize-space(.),"Delete")]');
  await app.waitText('Do you want to delete this');
  // Confirm delete
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(5);
  // The paid bill is gone from the list
  await app.assertNotVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id][contains(.,"QA_Party_Debtor")] and .//div[@col-id][contains(.,"Paid") and not(contains(.,"UnPaid"))] and .//div[@col-id][contains(.,"100.00")]]');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+L opens Ledger Master
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('placeholder=Search here..', 'Cash Account');
  await app.sleep(2.5);
  // After delete: Cash Account back to 50.00 Dr
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="Cash Account"]]//div[@col-id][contains(normalize-space(.),"50.00 Dr")]');
  await app.fill('placeholder=Search here..', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // Party balance unchanged by the paid bill (1,700.00 Dr)
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Party_Debtor"]]//div[@col-id][contains(normalize-space(.),"1,700.00 Dr")]', { note: 'Party balance unchanged by the paid bill (1,700.00 Dr)' });
  // After delete: Google Pay has no balance
  await app.assertNotVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="Google Pay"]]//div[@col-id][contains(normalize-space(.),"Dr")]', { note: 'After delete: Google Pay has no balance' });
  await app.screenshot('TC_SALE_292');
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
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting', { insideModal: true });
  // Mode of Payment Required ? back to No (as found)
  await app.select('#txtisModeofPayment', 'No');
  await app.sleep(2);
  await app.assertValue('#txtisModeofPayment', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.closeForm();
});
