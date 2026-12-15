// TC_ACC_110: Modify Bill-Time Payment (Increase)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-044
//   - Scenario: Bill Amount = ₹1,000 / Paid at save = ₹300 → modified to ₹500
//   - Manual steps: Save bill with payment ₹300 / Edit bill → change payment to ₹500
// Expected:
//   - Outstanding: 500
//   - Advance: 0
// Destructive: yes
// spec-hash: 561e48ae68615c61
import { test, expect } from '../../lib/fixtures';

test('Modify Bill-Time Payment (Increase) → in QA Billing General → set Mode of Payment Required ? = Yes → pick QA_Party_Debtor → pick QA_Item_GST12 → save → Outstanding: 500', { tag: ['@TC_ACC_110', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_110', createsData: true });
  await app.useCompany('QA Billing General');
  // Sale bill: Mode Of Payment window on save
  await app.setSetting('Mode of Payment Required ? = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of the test bill
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 1,000.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"1,000.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment window
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.press('Control+a', { target: '#txt-amount-0' });
  await app.press('3', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  // Cash 300
  await app.press('Enter', { target: '#txt-amount-0' });
  await app.sleep(1);
  // SAVE in Mode Of Payment if the window shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Bill Adjustment: save as proposed if shown
  await app.press('F10', { optional: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale bill list
  await app.press('Alt+M');
  await app.sleep(5);
  // Focus Bill-A
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Open the bill
  await app.press('Enter');
  await app.sleep(4);
  // Alert! acknowledge
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true });
  // Modify
  await app.press('F3', { optional: true });
  await app.sleep(3);
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment window
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.press('Control+a', { target: '#txt-amount-0' });
  await app.press('5', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  await app.press('0', { target: '#txt-amount-0' });
  // Cash 500
  await app.press('Enter', { target: '#txt-amount-0' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(2);
  await app.press('F10', { optional: true });
  // Bill updated
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt to read the bill balances
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 1
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Bill-A outstanding 500.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]][contains(.,"500.00")]');
  await app.screenshot('TC_ACC_110');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(2);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
