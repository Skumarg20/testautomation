// TC_ACC_156: Receipt + Sale Return Both Adjusted Then Sale Return Deleted
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-090
//   - Scenario: Bill Amount = ₹1,000 / Receipt = ₹400 / Sale Return = ₹300
//   - Manual steps: Adjust both / Delete sale return
// Expected:
//   - Outstanding: 1000
//   - Advance: 0
// Destructive: yes
// spec-hash: 5352b322d7e16c5a
import { test, expect } from '../../lib/fixtures';

test('Receipt + Sale Return Both Adjusted Then Sale Return Deleted → in QA Billing General → pick QA_Pg_12 → pick QA_Item_GST12 → save → Outstanding: 1000', { tag: ['@TC_ACC_156', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_156', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill-A number
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_12 (Bill By Bill)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_12');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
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
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Value 1000.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"1,000.00") or contains(.,"1000.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment (only if it opens): Cash 0 = credit bill
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // If Bill Adjustment opens: save as proposed
  await app.press('F10', { optional: true });
  // E-Way detail popup, if shown
  await app.press('Escape', { optional: true });
  // Print popup = bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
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
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('4', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 400
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjust against Bill-A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 400.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(.,"400.00") or contains(.,"400.00")][1]');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(3);
  // New Sale Return
  await app.press('F2');
  await app.sleep(3);
  // Date -> Party list
  await app.press('Enter', { optional: true });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details popup
  await app.waitText('Returns of Bills');
  // Manual return (no bill reference)
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true });
  await app.sleep(3);
  // Cr. Note number SR1
  await app.readValue('[formcontrolname="entryNo"]', 'sr');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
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
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Value 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"300.00") or contains(.,"300.00")]');
  // Save the return
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment: refund 0
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjust the return against Bill-A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 300.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(.,"300.00") or contains(.,"300.00")][1]');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Print popup = return saved
  await app.waitText('Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the next return
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(3);
  await app.sleep(1);
  // SR1 is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.sr}"]]');
  // Focus SR1 row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.sr}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Row menu (three dots)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.sr}"]]//button[contains(@class,"mksBtn")][not(contains(@class,"print"))][not(contains(@class,"edit"))]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//div[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Delete"]');
  await app.waitText('Do you want to delete');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(4);
  // SR1 gone from the return list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.sr}"]]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (only to reach Select Party + F8)
  await app.press('Alt+n', { note: 'New sale bill (only to reach Select Party + F8)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Highlight QA_Pg_12
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2);
  // F8 Outstanding of the highlighted party (bill-wise)
  await app.press('F8');
  await app.waitText('Outstanding');
  await app.sleep(3);
  // Bill-A outstanding 600.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.b}"]][.//div[@col-id][normalize-space()="600.00" or normalize-space()="600.00"]]');
  await app.screenshot('outstanding');
  await app.cleanup(async () => {
    // Close Outstanding
    await app.press('Escape');
    await app.sleep(1.5);
    // Close Select Party
    await app.press('Escape', { note: 'Close Select Party' });
    await app.sleep(1.5);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
