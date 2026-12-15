// TC_COTH_177: Daily flow 6: partial receipt leaves the remaining balance on the same bill
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, e2e, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: new sale bill 1000 for the customer
//   - Manual steps: Receipt 400 adjusted to the bill; open Outstanding and a second Receipt's bill adjustment window
//   - KB: support MB-35577, MB-31902; jira MBC-7120
// Expected:
//   - Outstanding shows the bill with 600 pending; second receipt's adjustment window shows balance 600 Dr (not the invoice amount)
// Destructive: yes
// spec-hash: cfb2690ac7e4172a
import { test, expect } from '../../lib/fixtures';

test('Daily flow 6: partial receipt leaves the remaining balance on the same bill → in QA GST Billing General → save → Outstanding shows the bill with 600 pending; second receipt\'s adjustm…', { tag: ['@TC_COTH_177', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_177', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Remember this new bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  // Rate 100 (item default)
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Invoice Value 1,120.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,120.00")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Mode Of Payment (when on): SAVE as credit
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  // Bill Adjustment (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Print window = bill saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Open Receipt
  await app.press('Alt+R');
  await app.waitText('Receipt Voucher');
  await app.sleep(2);
  // List opened: Create
  await app.press('F2', { ifText: 'Receipt Voucher List' });
  await app.sleep(2);
  // Mode: keep Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Space in the ledger cell opens the ledger list
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Space in the ledger cell opens the ledger list' });
  // Account list opens
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.press('0');
  // Amount 400
  await app.press('Enter');
  await app.sleep(1);
  // Short amount 0
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Bill {ctx.bno} balance 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][contains(normalize-space(.),"1,120.00")]', { note: 'Bill {ctx.bno} balance 1,120.00' });
  // Bill {ctx.bno}
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]]', { insideModal: true });
  // Tick the bill
  await app.press('Space');
  await app.sleep(1.5);
  // Adjusted 400.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(.),"400.00")]');
  // Save the bill adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save the receipt
  await app.press('F10');
  // 'Receipt Voucher Saved Successfully'
  await app.waitText('Saved Successfully');
  // Close the print popup
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.waitText('QA_Party_Debtor');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Party_Debtor"]');
  await app.sleep(1);
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Adjusted 400
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Adjustment" and starts-with(normalize-space(.),"400")]');
  // Outstanding 720
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"720")]');
  await app.screenshot('TC_COTH_177_os');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Open Receipt
  await app.press('Alt+R');
  await app.waitText('Receipt Voucher');
  await app.sleep(2);
  // List opened: Create
  await app.press('F2', { ifText: 'Receipt Voucher List' });
  await app.sleep(2);
  // Mode: keep Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Space in the ledger cell opens the ledger list
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Space in the ledger cell opens the ledger list' });
  // Account list opens
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Amount 100
  await app.press('Enter');
  await app.sleep(1);
  // Short amount 0
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Second receipt sees balance 720, not 1,120
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][contains(normalize-space(.),"720")]', { note: 'Second receipt sees balance 720, not 1,120' });
  await app.screenshot('TC_COTH_177_ba');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
});
