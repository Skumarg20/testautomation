// TC_SALE_181: Bill number after deletion
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-148 (Ajay row 148)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Create → delete → create another bill
//   - Needs: changes tenant settings, xdist group
//   - Data: last sale bill in the list is 0000011 before the run (bill numbers are absolute)
//   - Settings: Mode of Payment required in Sale = Yes (left Yes), Sale BackDate Billing = Yes
// Expected:
//   - After deleting the last bill (0000012), the next new bill takes 0000012 again: the sequence continues from the last existing bill number
// Destructive: yes
// spec-hash: bc03cb6960d1a70e
import { test, expect } from '../../lib/fixtures';

test('Bill number after deletion → in QA Pharma Distribution → open Dashboard → save → After deleting the last bill (0000012), the next new bill takes 00000…', { tag: ['@TC_SALE_181', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_181', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Mode of Payment required in Sale = Yes', 'Sale BackDate Billing = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.assertSetting('Mode of Payment required in Sale = Yes');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_MH');
  // Pick QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true, note: 'Pick QA_Party_MH' });
  await app.press('Enter');
  await app.waitText('Pending Orders of QA_Party_MH');
  // Skip pending orders
  await app.press('Escape');
  await app.waitText('Pending Quotation');
  // Skip pending quotations
  await app.press('Escape');
  await app.sleep(4);
  // Type QA_Item_GST5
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
  await app.sleep(4);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Take batch QAB5
  await app.press('Enter', { note: 'Take batch QAB5' });
  await app.assertVisible('#txt-quantity-0');
  // Let the Last Deal panel load
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Quantity 2 x 50 = 100
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Quantity 2 taken
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // New bill number 0000012 (last bill in the list is 0000011)
  await app.assertValue('[formcontrolname="entryNo"]', '0000012');
  // Save
  await app.press('F10');
  // Mode of payment window
  await app.waitText('Mode Of Payment');
  // Bill amount 100.00 still to adjust
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '100.00');
  await app.press('Control+A');
  // Cash Account: 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Bill saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // Next new bill
  await app.waitText('Select Party');
  await app.waitText('Cash Account');
  // Any party, to leave the new bill
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Close the item list if it opened (harmless otherwise)
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill List
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Let the list load
  await app.sleep(6);
  // Bill 0000012 saved
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//div[@col-id="entryNo" and normalize-space()="0000012"]');
  // Row menu of bill 0000012
  await app.click('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//button[contains(@class,"mksBtn")][3]');
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Delete"]', { insideModal: true });
  // Confirmation: delete Bill No.- 0000012?
  await app.waitText('Do you want to delete this');
  await app.assertText('0000012');
  // Yes, delete
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // Let the list reload
  await app.sleep(6);
  // Bill 0000012 is gone; last bill is 0000011
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//div[@col-id="entryNo" and normalize-space()="0000011"]');
  await app.openScreen('dashboard');
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party (bill number is filled)
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Next bill continues the sequence from the last existing bill: 0000012 again, no gap
  await app.assertValue('[formcontrolname="entryNo"]', '0000012');
  await app.screenshot('TC_SALE_181');
  // Any party, to leave the new bill
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Close the item list if it opened (harmless otherwise)
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
