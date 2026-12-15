// TC_SALE_295: Check Mode of Payments with multiple modes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-034 (Sale checklist row 34)
//   - Group: Payment (MOP)
//   - Needs: any trade
//   - Settings: Mode of Payment required in Sale = Yes during the case (original No; the app does not keep No when changed back, left Yes); Sale BackDate Billing = Yes; Ask Party in Retail Billing #1 = Ask
//   - Data: QA_Party_MH has pending order OS000001 and quotation SQ00002 (skipped with Escape); QA_Item_GST5 batch QAB5 @ 50
// Expected:
//   - Mode Of Payment window offers several modes; the bill amount can be split (Cash 60 + Google Pay 40), the balance goes to 0.00
//   - Bill saves with status Paid and the split is kept when the bill is reopened
// Destructive: yes
// spec-hash: 71f0e8eb4426ae24
import { test, expect } from '../../lib/fixtures';

test('Check Mode of Payments with multiple modes → in QA Pharma Distribution → open Dashboard → Mode Of Payment window offers several modes; the bill amount can be s…', { tag: ['@TC_SALE_295', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_295', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Mode of Payment required in Sale = Yes during the case', 'Sale BackDate Billing = Yes', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Mode of Payment required in Sale = Yes during the case
  await app.ensureSetting('Mode of Payment required in Sale = Yes during the case', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.openScreen('dashboard');
  // Mode of payment window on save
  await app.setSetting('Mode of Payment required in Sale = Yes');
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
  // Save
  await app.press('F10');
  // Mode of payment window
  await app.waitText('Mode Of Payment');
  // Bill amount 100.00 still to adjust
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '100.00');
  // Modes offered: Cash Account, Google Pay, MargPay, Paytm, PhonePe
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="LedgerName"][contains(.,"Google Pay")]');
  await app.assertText('PhonePe');
  await app.press('Control+A');
  // Cash Account: 60
  await app.press('6');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Balance left 40
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '40.00', { note: 'Balance left 40' });
  // Google Pay amount
  await app.click('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="amount"]', { insideModal: true });
  await app.press('Control+A');
  // Google Pay: 40
  await app.press('4');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Two modes cover the bill
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '0.00');
  await app.screenshot('TC_SALE_295');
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
  // Bill saved and Paid with two modes
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_MH"]]//div[@col-id="Status" and normalize-space()="Paid"]');
  // Reopen the bill
  await app.click('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Save
  await app.press('F10');
  // Mode of payment window
  await app.waitText('Mode Of Payment');
  // Cash 60 kept
  await app.assertValue('#txt-amount-0', '60.00');
  // Google Pay 40 kept
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="amount" and contains(.,"40.00")]');
  // Close the window
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
