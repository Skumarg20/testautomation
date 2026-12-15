// TC_ACC_122: Bill-Time Payment + Sale Return + Receipt
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-056
//   - Scenario: Bill Amount = ₹1,000 / Paid at save = ₹300 / Sale Return = ₹400 / Receipt = ₹200
// Expected:
//   - Outstanding: 100
//   - Advance: 0
// Destructive: yes
// spec-hash: ba358f76ab8b1c10
import { test, expect } from '../../lib/fixtures';

test('Bill-Time Payment + Sale Return + Receipt → in QA Billing General → set Mode of Payment required in Sale = Yes → pick QA_Pg_12 → pick QA_Item_GST12 → save → Outstanding: 100', { tag: ['@TC_ACC_122', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_122', createsData: true });
  await app.useCompany('QA Billing General');
  // Saving a sale bill opens Mode Of Payment (runner puts it back)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill number (Bill-A)
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_12');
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
  // Invoice value 1,000.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"1,000.00")]');
  await app.clickText('Bill No.');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 if focus only moved to Additional Details
  await app.press('F10', { optional: true });
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash received 300
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '300', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  // SAVE in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment (if it opens)
  await app.press('F10', { optional: true });
  // Saved; print popup
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Return + (new return)
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Sale Return Credit Note');
  await app.sleep(3);
  // Date
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  // Close it to pick the party first
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close it to pick the party first' });
  await app.sleep(1.5);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(0.8);
  // Party list
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txtbillNo' });
  // Bill-A number
  await app.fill('#txtbillNo', '{ctx.b}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2.5);
  // Bill-A found: 1000.00
  await app.assertValue('#txttotaliteminvoice', '1000.00');
  // Ok
  await app.press('Enter');
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // Load the bill's items
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Qty cell of the loaded line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc
  await app.press('Enter');
  await app.sleep(1.5);
  // Return value 400
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00")]');
  // Cr. Note number SR1
  await app.readValue('[formcontrolname="entryNo"]', 'sr1');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Bill Adjustment / second F10 (if it opens)
  await app.press('F10', { optional: true });
  await app.sleep(1.5);
  // Excess to Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed" or normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the party list of the next return
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('2', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 200
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjust against Bill-A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 200.00 (only the bill balance can be adjusted)
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"200.00")][1]', { note: 'Adjusted Amount 200.00 (only the bill balance can be adjusted)' });
  // Save the adjustment
  await app.press('F10');
  await app.sleep(2);
  // Remaining amount goes to Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed" or normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.waitText('QA_Pg_12');
  await app.sleep(3);
  // QA_Pg_12
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Pg_12"]');
  await app.sleep(1);
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill-A Outstanding 100
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.b}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"100")]');
  await app.screenshot('TC_ACC_122');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
