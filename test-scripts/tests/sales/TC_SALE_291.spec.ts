// TC_SALE_291: Modification + MOP
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-183 (Ajay row 183)
//   - Group: Payment (MOP)
//   - Manual steps: Modify paid bill
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Mode of Payment Required ? (Sale Bill Setting > Basic Setting) = Yes during the steps, back to No at the end
// Expected:
//   - Payment/balance status should remain consistent
// Destructive: yes
// spec-hash: 90054c548ed7446c
import { test, expect } from '../../lib/fixtures';

test('Modification + MOP → in QA Garment → open Sale Bill → save → Payment/balance status should remain consistent', { tag: ['@TC_SALE_291', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_291', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Mode of Payment Required ? = Yes
  await app.select('#txtisModeofPayment', 'Yes');
  await app.press('Escape');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open the party window
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  // Party QA_Party_Debtor (credit party)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Party_Debtor"]', { insideModal: true });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  // Item list loaded
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 7
  await app.press('7', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line amount 7 x 50 = 350
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"350.00")]');
  // Save
  await app.press('F10');
  // Mode of Payment window
  await app.waitText('Mode Of Payment');
  // Cash Account 100 (partial payment)
  await app.press('1', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.press('Enter', { target: '#txt-amount-0' });
  // Balance 350 - 100 = 250
  await app.assertValue('#BalanceAdjusted', '250.00', { note: 'Balance 350 - 100 = 250' });
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill saved; Print window
  await app.waitText('Select Format');
  // Close the Print window
  await app.press('Escape');
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('Transaction data will be loss');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('GST Invoice List');
  // The new bill (350.00) is the last row
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"350.00")]');
  // Status Partial
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="Status"])[last()][contains(.,"Partial")]');
  // Modify the bill (pencil)
  await app.click('xpath=(//div[@row-index]//div[@col-id="1"])[last()]//button[1]');
  await app.waitText('QA_Item_GST5');
  // Qty of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Quantity 8
  await app.press('8', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // New amount 8 x 50 = 400
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"400.00")]');
  // Save the modification
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // The earlier cash payment 100 is kept
  await app.assertValue('#txt-amount-0', '100.00');
  // Balance 400 - 100 = 300
  await app.assertValue('#BalanceAdjusted', '300.00', { note: 'Balance 400 - 100 = 300' });
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Select Format');
  // Close the Print window (back to the list)
  await app.press('Escape');
  await app.waitText('GST Invoice List');
  // Bill total now 400.00
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="totaliteminvoice"])[last()][contains(.,"400.00")]');
  // Still Partial (100 paid of 400)
  await app.assertVisible('xpath=(//div[@row-index]//div[@col-id="Status"])[last()][contains(.,"Partial")]');
  await app.screenshot('TC_SALE_291');
  // Put the setting back
  await app.openScreen('sale_bill');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Mode of Payment Required ? = No (default)
  await app.select('#txtisModeofPayment', 'No');
  await app.press('Escape');
});
