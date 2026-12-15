// TC_ACC_134: Advance Used Then Bill Deleted
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-068
//   - Scenario: Advance = ₹1,000 / Bill Amount = ₹600
//   - Manual steps: Adjust advance to bill / Un-adjust advance / Delete bill
// Expected:
//   - Outstanding: 0
//   - Advance: 1000
// Destructive: yes
// spec-hash: 8d0eb5f586f0e940
import { test, expect } from '../../lib/fixtures';

test('Advance Used Then Bill Deleted → in QA Billing General → pick QA_Pg_12 → save → pick QA_Item_GST12 → open Receipt → Outstanding: 0', { tag: ['@TC_ACC_134', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_134', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Advance (no bill)
  await app.select('#drpRefType', 'Advance', { insideModal: true });
  await app.sleep(1.5);
  // Save the adjustment window
  await app.press('F10');
  await app.sleep(2);
  // Amount will be transfered into Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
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
  await app.press('6', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '6');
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
  // Value 600.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"600.00") or contains(.,"600.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment (only if it opens): Cash 0 = credit bill
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Party has an unadjusted advance
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjust the 1,000.00 Cr advance against this bill
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@role="gridcell" and contains(.,"1,000.00 Cr")]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.sleep(2);
  // Remaining amount to Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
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
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Open the receipt
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"QA_Pg_12")][contains(.,"1,000.00") or contains(.,"1000.00")])[1]');
  await app.sleep(3);
  // Modify Receipt Voucher
  await app.press('F3');
  await app.sleep(3);
  // Party amount cell (col-id guessed from #txt-drAmount-0)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="drAmount"]');
  // Opens Bill Adjustment
  await app.press('Enter');
  await app.press('Enter', { optional: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Untick Bill-A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  // 1000 Amount will be transfered into Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { insideModal: true });
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Save the receipt
  await app.press('F10');
  // Receipt saved/updated
  await app.waitText('Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale bill list
  await app.press('Alt+M');
  await app.sleep(5);
  // Focus Bill-A row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Focused row is Bill-A
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]][contains(.,"QA_Pg_12")]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//button[last()]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Delete"]');
  await app.sleep(1.5);
  // Confirmation with the bill number
  await app.waitText('Do you want to delete this');
  await app.assertText('{ctx.b}');
  // Yes, delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Delete not refused
  await app.assertNoText('Adjustment Available');
  await app.sleep(2);
  // Bill-A gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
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
  // No open row for Bill-A
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.b}"]]');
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
