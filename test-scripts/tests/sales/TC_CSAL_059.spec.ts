// TC_CSAL_059: Round off is recalculated after an additional charge row is edited
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, roundoff, charges, passed
// Preconditions:
//   - Settings: Round off = Auto; Cursor wait on Additional Ledgers = Wait on Tab
//   - Manual steps: bill total 100.20 -> Tab -> add Freight 10.45 -> change Freight to 10.10
//   - KB: sales-purchase/08 D11 (removeRoundOffExpense on expense edit)
//   - Settings: Round off Required in Sale? = Auto (asserted, not changed)
//   - Data: QA_Party_Debtor, QA_Item_GST12, expense ledger Freight - Inward; the steps save one bill and edit it
// Expected:
//   - Round off follows the final total (110.30 -> 110.00, -0.30), not the earlier value
// Destructive: yes
// spec-hash: 7aa40d0642ae4b22
import { test, expect } from '../../lib/fixtures';

test('Round off is recalculated after an additional charge row is edited → in QA Mobile Trade → set Round off Required in Sale? = Auto → Round off follows the final total (110.30 -> 110.00, -0.30), not the…', { tag: ['@TC_CSAL_059', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_059', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Round off = Auto', 'Cursor wait on Additional Ledgers = Wait on Tab', 'Round off Required in Sale? = Auto'] });
  // Precondition: Round off = Auto
  await app.ensureSetting('Round off = Auto', { optionalEnv: true });
  // Precondition: Cursor wait on Additional Ledgers = Wait on Tab
  await app.ensureSetting('Cursor wait on Additional Ledgers = Wait on Tab', { optionalEnv: true });
  // Precondition: Round off Required in Sale? = Auto
  await app.ensureSetting('Round off Required in Sale? = Auto', { optionalEnv: true });
  // Precondition: Round off = Auto
  await app.ensureSetting('Round off Required in Sale? = Auto');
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
  // Rate cell
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('.', { target: '#txt-salePurchaseRate-0' });
  await app.press('2', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  // Rate 110.20
  await app.assertValue('#txt-salePurchaseRate-0', '110.20');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  // Line 1 x 110.20
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"110.20")]');
  // Remember the Bill No.
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // Empty row of Additional Details
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[last()]');
  await app.sleep(1);
  // Typing opens Select Expense
  await app.press('F', { target: '#txt-ledgerLinkID-2', note: 'Typing opens Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(2);
  await app.fill('input#SearchBox', 'Freight', { insideModal: true });
  await app.sleep(2);
  // Freight - Inward
  await app.press('Enter', { target: 'input#SearchBox' });
  await app.sleep(2);
  // No %
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.press('Control+a', { target: '#txt-amount-2' });
  await app.press('1', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  await app.press('.', { target: '#txt-amount-2' });
  await app.press('4', { target: '#txt-amount-2' });
  await app.press('5', { target: '#txt-amount-2' });
  // Freight 10.45
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Before save: 110.20 + 10.45 = 120.65 (round off is applied at save)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"120.65")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save: total 120.65 rounds to 121.00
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
  // Saved bill {ctx.bno}: 121.00 (120.65 rounded)
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]][.//div[@col-id="totaliteminvoice" and contains(.,"121.00")]]');
  // Bill {ctx.bno} in today's list
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]]');
  // Pencil (edit) on bill {ctx.bno}
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST12');
  await app.waitText('Freight - Inward');
  await app.sleep(3);
  // Round Off +0.35 on the saved bill
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="ledgerLinkID" and contains(.,"Round Off")]]//div[@col-id="amount" and normalize-space(translate(.," ",""))="0.35"]');
  // Freight 10.45
  await app.assertVisible('xpath=//div[@row-index="3"][.//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]]//div[@col-id="amount" and normalize-space(translate(.," ",""))="10.45"]');
  // Freight amount cell
  await app.click('xpath=(//div[@row-index="3"]//div[@col-id="amount"])[last()]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-amount-3' });
  await app.press('1', { target: '#txt-amount-3' });
  await app.press('0', { target: '#txt-amount-3' });
  await app.press('.', { target: '#txt-amount-3' });
  await app.press('1', { target: '#txt-amount-3' });
  await app.press('0', { target: '#txt-amount-3' });
  await app.sleep(0.5);
  // Freight changed to 10.10
  await app.assertValue('#txt-amount-3', '10.10');
  await app.press('Enter', { target: '#txt-amount-3' });
  await app.sleep(2);
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the modified bill (round off is recalculated at save)
  await app.press('F10');
  // Toast: Sale Bill Updated Successfully!
  await app.waitText('Sale Bill Updated Successfully');
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // List: bill {ctx.bno} is now 120.00 (120.30 rounded), not 121.00
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]][.//div[@col-id="totaliteminvoice" and contains(.,"120.00")]]');
  // Bill {ctx.bno} in today's list
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]]');
  // Pencil (edit) on bill {ctx.bno}
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.bno}"]]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST12');
  await app.waitText('Freight - Inward');
  await app.sleep(3);
  // Round Off follows the final total: -0.30
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="ledgerLinkID" and contains(.,"Round Off")]]//div[@col-id="amount" and normalize-space(translate(.," ",""))="-0.30"]');
  // Freight 10.10
  await app.assertVisible('xpath=//div[@row-index="3"][.//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]]//div[@col-id="amount" and normalize-space(translate(.," ",""))="10.10"]');
  // Invoice Value 120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"120.00")]');
  await app.screenshot('TC_CSAL_059');
  // Esc Close (no changes)
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
