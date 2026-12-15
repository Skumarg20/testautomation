// TC_ACC_073: Sale Bill with Partial Receipt
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-007
//   - Scenario: Bill Amount = ₹1,000 / Receipt = ₹400
//   - Manual steps: Create bill ₹1,000 / Adjust receipt of ₹400
// Expected:
//   - Outstanding: 600
//   - Advance: 0
// Destructive: yes
// spec-hash: 7f641a3367a5a56d
import { test, expect } from '../../lib/fixtures';

test('Sale Bill with Partial Receipt → in QA Billing General → pick QA_OA073_ → save → pick QA_Item_GST12 → Outstanding: 600', { tag: ['@TC_ACC_073', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_073', createsData: true });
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
  // Bill No. of Bill A
  await app.readValue('[formcontrolname="entryNo"]', 'A');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New Bill-By-Bill customer for this case
  await app.fill('#txtlegername', 'QA_OA073_{today}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  // Station Others
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  // Mobile (mandatory)
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  // Save
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the (cleared) Create Ledger window
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_OA073_{today}', { insideModal: true });
  await app.sleep(2);
  // Select the new party
  await app.press('Enter', { target: 'input#SearchBox', note: 'Select the new party' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_OA073_{today}');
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
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100 (non-GST company: bill = qty x 100)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill A = 1000
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][(contains(.,"1,000.00") or contains(.,"1000.00"))]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  // Credit bill saved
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_OA073_{today}', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_OA073_{today}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OA073_{today}"]', { insideModal: true });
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
  // Tick / untick Bill A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.A}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 400
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"400.00") or contains(normalize-space(),"400.00")][1]');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(2);
  // Amount will be transfered into Advance. Want to proceed ? -> Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="Proceed"]', { optional: true, insideModal: true });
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
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.sleep(4);
  await app.waitText('QA_OA073_{today}');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_OA073_{today}"]');
  await app.sleep(1);
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill A outstanding 600
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.A}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"600")]');
  // Bill A BillAmt 1000
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.A}"]]//div[@col-id="BillAmt" and starts-with(normalize-space(.),"1000")]');
  // Bill A Adjustment 400
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.A}"]]//div[@col-id="Adjustment" and starts-with(normalize-space(.),"400")]');
  // No advance (negative) row
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"-")]');
  await app.screenshot('TC_ACC_073');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
