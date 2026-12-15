// TC_CACC_103: Adjusting more than a bill's balance shows 'The entered amount cannot exceed the bill value'
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, outstanding, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: Bill-by-Bill party with a pending bill of 500
//   - Manual steps: Receipt 800 -> Bill Adjustment -> type Adjusted Amt. 600 on the 500 bill
//   - KB: bill.adjustment.new.component.ts:1424 (via e2e_scripts outstanding-advance.md)
// Expected:
//   - Message 'The entered amount cannot exceed the bill value 500' and the amount is not accepted
// Destructive: yes
// spec-hash: 6faff9ce2ae65217
import { test, expect } from '../../lib/fixtures';

test('Adjusting more than a bill\'s balance shows \'The entered amount cannot exceed th… → in QA Billing General → pick QA_Pg_12 → save → Message \'The entered amount cannot exceed the bill value 500\' and the…', { tag: ['@TC_CACC_103', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_103', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (pending bill for the party)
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_12 (Bill By Bill)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true });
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
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Pending bill of 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"300.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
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
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 500 (more than the 300 bill)
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Pick the test bill (fills its balance 300)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//span[contains(@class,"checkbox")]', { insideModal: true, note: 'Pick the test bill (fills its balance 300)' });
  await app.sleep(1);
  // Adjusted Amount 300.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"300.00")][1]');
  // Adjusted Amt. cell of the bill (col-id guessed)
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]//div[contains(translate(@col-id,"ADJUST","adjust"),"adjust")][last()]', { insideModal: true });
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.press('0');
  // Adjusted 400 > bill 300
  await app.press('Enter');
  await app.waitText('The entered amount cannot exceed the bill value');
  // 400 not accepted
  await app.assertNoText('400.00');
  await app.screenshot('TC_CACC_103');
  await app.cleanup(async () => {
    // Close without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: Sale bill list
    await app.press('Alt+M');
    await app.sleep(5);
    // Focus the test bill row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//div[@col-id="entryNo"]');
    await app.sleep(1);
    // Focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]][contains(.,"300.00")][contains(.,"QA_Pg_12")]');
    // Row menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]//button[last()]');
    await app.sleep(1);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Delete"]');
    await app.sleep(1.5);
    // Confirm delete
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Test bill gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
