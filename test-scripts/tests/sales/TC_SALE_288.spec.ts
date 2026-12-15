// TC_SALE_288: MOP payment modification
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-120 (Ajay row 120)
//   - Group: Payment (MOP)
//   - Manual steps: Save bill → modify payment
//   - Needs: any trade
//   - Settings: Mode of Payment required in Sale = Yes (the steps set it; the app does not keep No when changed back, so it is left Yes)
//   - Data: QA_Party_MH pending order OS000001 / quotation SQ00002 are skipped with Escape
// Expected:
//   - The saved payment is shown again when the bill is modified; changing it (Cash 100 -> 10) saves, and the bill status changes from Paid to Partial
// Destructive: yes
// spec-hash: 3b2def40522b84a1
import { test, expect } from '../../lib/fixtures';

test('MOP payment modification → in QA Pharma Distribution → open Dashboard → set Mode of Payment required in Sale = Yes → save → The saved payment is shown again when the bill is modified; changing…', { tag: ['@TC_SALE_288', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_288', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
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
  // Saved bill is Paid (cash 100)
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_MH"]]//div[@col-id="Status" and normalize-space()="Paid"]');
  // Modify the bill
  await app.click('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Save
  await app.press('F10');
  // Mode of payment window
  await app.waitText('Mode Of Payment');
  // Saved payment shown: cash 100
  await app.assertValue('#txt-amount-0', '100.00');
  await app.press('Control+A');
  // Cash Account: 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Only 10 paid now
  await app.assertValue('[formcontrolname="BalanceAdjusted"]', '90.00');
  await app.screenshot('TC_SALE_288');
  // SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Modified bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  // Back to the list
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Status follows the new payment: Partial
  await app.assertVisible('xpath=(//div[@role="row" and .//div[@col-id="tmp_LedgerName"]])[last()][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_MH"]]//div[@col-id="Status" and normalize-space()="Partial"]');
});
