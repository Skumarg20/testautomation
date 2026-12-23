// TC_SALE_289: MOP cash + bank payment
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-121 (Ajay row 121)
//   - Group: Payment (MOP)
//   - Manual steps: Create bill → split payment between cash/bank
//   - Needs: any trade
//   - Setting: Mode of Payment required in Sale = Yes (was No; the steps set it and put it back to No)
//   - Data: QA_Item_GST12 (S.Rate 100); MOP ledgers Cash Account + Google Pay (bank-type UPI ledger; no other bank ledger in this company). The steps save one cash bill of 300.00 and delete it at the end
// Expected:
//   - A 300.00 bill paid Cash 200 + Google Pay 100 in the Mode Of Payment window saves (Sale Bill Saved Successfully, Balance Amount 0.00), the bill is Paid, Google Pay ledger shows 100.00 Dr; deleting the bill clears it again
// Destructive: yes
// spec-hash: e43cf54c02efbb31
import { test, expect } from '../../lib/fixtures';

test('MOP cash + bank payment → in QA Billing General → set Mode of Payment required in Sale = Yes → open Sale Bill → save → A 300.00 bill paid Cash 200 + Google Pay 100 in the Mode Of Payment w…', { tag: ['@TC_SALE_289', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_289', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // MOP window on save (was No)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('placeholder=Search here..', 'Google Pay');
  await app.sleep(2);
  // Google Pay has no balance before
  await app.assertNotVisible('xpath=//div[@row-index][.//div[normalize-space()="Google Pay"]]//div[contains(.,"Dr")]', { note: 'Google Pay has no balance before' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Product cell opens Select Item
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  // Qty 3 x 100 = 300
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (first F10 stops on Mobile No.)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Cash Account amount
  await app.click('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="amount"]', { insideModal: true });
  // Cash 200
  await app.fill('#txt-amount-0', '200', { insideModal: true });
  await app.press('Enter', { target: '#txt-amount-0' });
  // Next line: Google Pay
  await app.press('Enter', { target: '#txt-Remarks-0' });
  // Google Pay gets the balance 100.00
  await app.assertValue('#txt-amount-1', '100.00', { note: 'Google Pay gets the balance 100.00' });
  await app.press('Enter', { target: '#txt-amount-1' });
  // Balance Amount 0.00
  await app.assertValue('#BalanceAdjusted', '0.00', { note: 'Balance Amount 0.00' });
  await app.screenshot('TC_SALE_289_mop');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  // Leave the new blank bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Ledger Master');
  await app.fill('placeholder=Search here..', 'Google Pay');
  await app.sleep(2);
  // Google Pay 100.00 Dr
  await app.assertVisible('xpath=//div[@row-index][.//div[normalize-space()="Google Pay"]]//div[contains(.,"100.00 Dr")]');
  await app.screenshot('TC_SALE_289_ledger');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // The 300.00 cash bill is Paid
  await app.assertVisible('xpath=//div[@row-index][.//div[contains(.,"Cash Account")]][.//div[contains(.,"300.00")]]//div[normalize-space()="Paid"]');
  // Three dots on the 300.00 bill
  await app.click('xpath=//div[@row-index][.//div[contains(.,"300.00")]]//div[@col-id="1"]//button[3]');
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this');
  // Confirm delete (clean-up)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Bill gone
  await app.assertNotVisible('xpath=//div[@row-index][.//div[contains(.,"300.00")]]');
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('placeholder=Search here..', 'Google Pay');
  await app.sleep(2);
  // Deleting the bill clears the Google Pay part too
  await app.assertNotVisible('xpath=//div[@row-index][.//div[normalize-space()="Google Pay"]]//div[contains(.,"Dr")]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Restore
  await app.setSetting('Mode of Payment required in Sale = No');
});
