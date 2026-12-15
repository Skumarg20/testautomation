// TC_CSAL_066: Cash bill - tender less than bill amount gives 'In cash bill, Tender Amount Should not be less than Billing Amount'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, payment, negative, passed
// Preconditions:
//   - Settings: Mode of Payment = Yes
//   - Data: Cash ledger bill of 500
//   - Manual steps: Save -> Mode of Payment window -> Cash 400 -> Save
//   - KB: inventory-transaction/pos-counter-sale.md 5.2 (AlertMsg.TotalPayment, G:19386)
//   - Setting: Sale Bill Setting > Mode of Payment Required ? = Yes in the steps, back to No (as found)
// Expected:
//   - Message In cash bill, Tender Amount Should not be less than Billing Amount; the bill is not saved
// Destructive: yes
// spec-hash: 54ac6bf1dd1961b3
import { test, expect } from '../../lib/fixtures';

test('Cash bill - tender less than bill amount gives \'In cash bill, Tender Amount Sho… → in QA Mobile Trade → go to /dashboard → Message In cash bill, Tender Amount Should not be less than Billing A…', { tag: ['@TC_CSAL_066', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_066', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Mode of Payment = Yes', 'Mode of Payment Required ? = Yes in the steps, back to No'] });
  // Precondition: Mode of Payment = Yes
  await app.ensureSetting('Mode of Payment = Yes', { optionalEnv: true });
  // Precondition: Mode of Payment Required ? = Yes in the steps, back to No
  await app.ensureSetting('Mode of Payment Required ? = Yes in the steps, back to No', { optionalEnv: true });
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
  await app.waitText('Cash Account');
  // Pick party Cash Account in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="Cash Account"]', { insideModal: true, note: 'Pick party Cash Account in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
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
  await app.waitText('Cash Account');
  // Pick party Cash Account in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="Cash Account"]', { insideModal: true, note: 'Pick party Cash Account in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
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
  // Cash bill of 5 x 100 = 500.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"500.00")]');
  // F10: goes to Bill Discount
  await app.press('F10');
  await app.sleep(1.5);
  // F10: save opens Mode Of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(1.5);
  // Cursor on Cash Account amount
  await app.assertVisible('#txt-amount-0:focus');
  // Cash 400 (less than 500)
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="SAVE"]', { insideModal: true });
  // Message: In cash bill, Tender Amount Should not be less than Billing Amount
  await app.waitText('Tender Amount Should not be less than Billing Amount');
  await app.screenshot('TC_CSAL_066');
  // Not saved: no print window
  await app.assertNotVisible('xpath=//*[contains(normalize-space(.),"Select Format")]');
  // Balance Amount 100.00 still open
  await app.assertValue('#BalanceAdjusted', '100.00', { note: 'Balance Amount 100.00 still open' });
  // Close Mode Of Payment
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill without saving
  await app.closeForm();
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
