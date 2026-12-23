// TC_SALE_156: Check if the bill created by the user is saved in the database successfully
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-044 (Sale checklist row 44)
//   - Group: GST and tax
//   - Needs: any trade
// Expected:
//   - After F10 the bill is saved (print window opens), it is listed in Sale > Bill list with its amount, and reopening it shows the saved party, item line and Invoice Value
// Destructive: yes
// spec-hash: 5b43aff11f515ec3
import { test, expect } from '../../lib/fixtures';

test('Check if the bill created by the user is saved in the database successfully → in QA Computer Hardware → open Sale Bill → save → After F10 the bill is saved (print window opens), it is listed in Sal…', { tag: ['@TC_SALE_156', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_156', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_NonGST (the item list opens and filters as you type)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('N');
  await app.press('o');
  await app.press('n');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.sleep(2);
  // Click QA_Item_NonGST in the item list
  await app.clickText('QA_Item_NonGST', { insideModal: true });
  // Pick QA_Item_NonGST
  await app.press('Enter', { note: 'Pick QA_Item_NonGST' });
  // QA_Item_NonGST is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NonGST")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 45
  await app.press('4');
  await app.press('5');
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Invoice Value 45.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"45.00")]');
  // Save the bill
  await app.press('F10');
  // Print window after save = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  // A new empty bill opens with its party list
  await app.sleep(4, { note: 'A new empty bill opens with its party list' });
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Bill of QA_Party_Debtor shows 45.00 in the list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="totaliteminvoice" and contains(.,"45.00")]');
  // Open the saved bill again
  await app.click('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"45.00")]]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(normalize-space(.),"QA_Item_NonGST")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(normalize-space(.),"45.00")]');
  // Reopened bill has the saved line and value
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"45.00")]');
  await app.screenshot('TC_SALE_156');
});
