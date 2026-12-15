// TC_CACC_102: Changing a ledger from On Account to Bill By Bill makes the adjustment window appear
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, masters, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Master > Accounts Master > Ledger -> F3 on QA_ party -> Balancing Method = Bill By Bill -> Update; then create a receipt
//   - KB: careportal:308672
// Expected:
//   - After the change the receipt opens the Bill Adjustment window for the party
// Destructive: yes
// spec-hash: aa1d519ee3119861
import { test, expect } from '../../lib/fixtures';

test('Changing a ledger from On Account to Bill By Bill makes the adjustment window a… → in QA Billing General → save → After the change the receipt opens the Bill Adjustment window for the…', { tag: ['@TC_CACC_102', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_102', createsData: true });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_OnAcc', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_OnAcc"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_OnAcc');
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
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"100.00")]');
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
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_OnAcc');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_OnAcc"]]');
  // Edit (modify)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_OnAcc"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  await app.assertValue('#txtlegername', 'QA_Party_OnAcc');
  // Balancing Method = Bill By Bill
  await app.select('#ddlBalancingMethod', 'Bill By Bill');
  await app.assertValue('#ddlBalancingMethod', 'Bill By Bill');
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_OnAcc', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_OnAcc"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 100
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Bill Adjustment lists the pending bill
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]]');
  await app.screenshot('TC_CACC_102');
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
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.fill('input[placeholder="Search here.."]', 'QA_Party_OnAcc');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_OnAcc"]]');
    // Edit (modify)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_OnAcc"]]//button[starts-with(@id,"Grideditbtn")]');
    await app.sleep(3);
    await app.assertValue('#txtlegername', 'QA_Party_OnAcc');
    // Balancing Method = On Account
    await app.select('#ddlBalancingMethod', 'On Account');
    await app.assertValue('#ddlBalancingMethod', 'On Account');
    // F10 Update
    await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
    await app.waitText('Record Updated Successfully');
    await app.sleep(2);
  });
});
