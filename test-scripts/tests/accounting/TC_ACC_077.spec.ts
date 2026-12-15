// TC_ACC_077: Receipt Modify to Excess
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-011
//   - Scenario: Bill Amount = ₹1,000 / Receipt = ₹900 → modified to ₹1,200
//   - Manual steps: Create bill ₹1,000 / Adjust receipt ₹900 / Modify receipt to ₹1,200
// Expected:
//   - Outstanding: 0
//   - Advance: 200
// Destructive: yes
// spec-hash: 40e6db5cc123d588
import { test, expect } from '../../lib/fixtures';

test('Receipt Modify to Excess → in QA Billing General → pick QA_Party_Debtor → pick QA_Item_GST12 → save → Outstanding: 0', { tag: ['@TC_ACC_077', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_077', createsData: true });
  await app.useCompany('QA Billing General');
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
  // SAVE in Mode Of Payment if the window shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('9', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 900
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Tick bill {ctx.b}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 900.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"900.00")][1]');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Side menu: fold groups
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Receipt
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Focus the test voucher
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="tmp_amount" and contains(.,"900.00")]])[1]//div[@col-id="tmp_ledgername"]');
  await app.sleep(1);
  // Open the voucher
  await app.press('Enter');
  await app.sleep(4);
  // Voucher view is open
  await app.assertVisible('role=button:F3 Modify');
  // F3 Modify
  await app.click('role=button:F3 Modify');
  await app.sleep(2);
  // Party line Credit amount
  await app.click('xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]');
  await app.sleep(1);
  await app.press('Control+A', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.press('1', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.sleep(0.3);
  await app.press('2', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.sleep(0.3);
  await app.press('0', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.sleep(0.3);
  await app.press('0', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.sleep(0.3);
  // Credit 1200
  await app.press('Enter', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="crAmount"]//input' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjusted Amount 1,000.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"1,000.00")][1]');
  // Save adjustment with an amount pending
  await app.press('F10');
  await app.waitText('Amount will be transfered into Advance');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="Proceed"]', { insideModal: true });
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Cash line Debit amount
  await app.click('xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]');
  await app.sleep(1);
  await app.press('Control+A', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  await app.press('1', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  await app.sleep(0.3);
  await app.press('2', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  await app.sleep(0.3);
  await app.press('0', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  await app.sleep(0.3);
  await app.press('0', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  await app.sleep(0.3);
  // Debit 1200
  await app.press('Enter', { target: 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]//input' });
  // Update the receipt
  await app.press('F10');
  // Receipt Voucher saved successfully
  await app.waitText('Successfully');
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
  // Bill fully adjusted: no longer pending
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]');
  // Advance 200.00 Cr listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"200.00 Cr")]');
  await app.screenshot('TC_ACC_077');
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
