// TC_SALE_293: mode of payment required
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-194 (Ajay row 194)
//   - Group: Payment (MOP)
//   - Manual steps: enable MOP->create and save bill
//   - Needs: changes tenant settings, xdist group
//   - Setting: Mode of Payment required in Sale = Yes (steps set it and put it back to No)
// Expected:
//   - With Mode of Payment required in Sale = Yes, saving a sale bill opens the Mode Of Payment window
// Destructive: yes
// spec-hash: e1bca71431b6caf6
import { test, expect } from '../../lib/fixtures';

test('mode of payment required → in QA Computer Hardware → set Mode of Payment required in Sale = Yes → save → With Mode of Payment required in Sale = Yes, saving a sale bill opens…', { tag: ['@TC_SALE_293', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_293', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Precondition: MOP required in Sale
  await app.setSetting('Mode of Payment required in Sale = Yes');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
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
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST5 (the item list opens and filters as you type)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  // Click QA_Item_GST5 in the item list
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // QA_Item_GST5 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Invoice Value 200.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"200.00")]');
  // Save the bill
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment window opens on save (Balance Amount field)
  await app.assertVisible('#BalanceAdjusted', { note: 'Mode Of Payment window opens on save (Balance Amount field)' });
  await app.assertText('This is the total amount you need to collect');
  // Cash Account row
  await app.assertText('Cash Account');
  // Balance Amount = bill amount
  await app.assertValue('#BalanceAdjusted', '200.000', { note: 'Balance Amount = bill amount' });
  await app.sleep(1);
  await app.assertText('Balance Amount');
  await app.screenshot('TC_SALE_293');
  // Cash Account amount cell
  await app.click('xpath=//div[contains(@class,"modal")]//div[@row-index="0"]//div[@col-id="amount"]', { insideModal: true });
  await app.sleep(1);
  // Cash Account amount 200
  await app.fill('input#txt-amount-0[appinputmask]', '200', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#BalanceAdjusted', '0.000');
  // SAVE in Mode Of Payment
  await app.click('xpath=//button[normalize-space()="SAVE"]', { insideModal: true });
  // Print window = bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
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
  // The 200.000 bill of QA_Party_Debtor shows Status Paid
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.000")]]//div[@col-id="Status" and normalize-space()="Paid"]');
  await app.press('Alt+h');
  await app.sleep(3);
  // Put the setting back
  await app.setSetting('Mode of Payment required in Sale = No');
});
