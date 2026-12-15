// TC_CACC_147: Journal for a Bill-by-Bill party shows only that party's pending bills in adjustment
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, outstanding, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: two parties with pending bills
//   - Manual steps: Journal -> Cr party A -> amount -> Bill Adjustment
//   - KB: support:cluster:accounts:voucher:6 (journal adjustment window showed wrong bills)
// Expected:
//   - Only party A's pending bills are listed with correct balances
// Destructive: yes
// spec-hash: 99179c72bbe119a4
import { test, expect } from '../../lib/fixtures';

test('Journal for a Bill-by-Bill party shows only that party\'s pending bills in adjus… → in QA GST Billing General → save → Only party A\'s pending bills are listed with correct balances', { tag: ['@TC_CACC_147', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_147', createsData: true });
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
  // Invoice Value 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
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
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Close the account list to set Cr
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
  // Cr/Dr of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]');
  // Cr
  await app.press('C');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master' });
  // Line 1 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2.5);
  // crAmount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '100', { insideModal: true });
  await app.assertValue('#txt-crAmount-0', '100');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  await app.waitText('Bill Adjustment');
  // Own bill listed
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]]');
  // No bill of another party
  await app.assertNotVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(.),"QA_Party_B2B")]');
  // Bill {ctx.bno} balance 112.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][contains(normalize-space(.),"112.00")]', { note: 'Bill {ctx.bno} balance 112.00' });
  // Bill {ctx.bno}
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]]', { insideModal: true });
  // Tick the bill
  await app.press('Space');
  await app.sleep(1.5);
  // Adjusted 100.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(.),"100.00")]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('Enter');
  // Line 2 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Freight - Inward', { insideModal: true });
  await app.sleep(2.5);
  // Pick Freight - Inward
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true, note: 'Pick Freight - Inward' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(normalize-space(.),"100.00")]');
  // Save
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next account list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next empty voucher
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Bill outstanding 112 - 100 = 12
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"12")]');
  await app.screenshot('TC_CACC_147');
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
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Purchase (folds other groups)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Side menu: Accounting Trans.
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Journal
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
    // The list opens first
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    // Clean-up: focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="tmp_amount" and contains(.,"100.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Open the voucher
    await app.press('Enter');
  });
  await app.sleep(4);
  await app.cleanup(async () => {
    // Delete
    await app.click('role=button:Del Delete', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(4);
});
