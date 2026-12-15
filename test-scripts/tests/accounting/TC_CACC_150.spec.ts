// TC_CACC_150: Credit note against a sale bill with Reference Type Agst reduces that bill
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, outstanding, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ sale bill 1000 to a Bill-by-Bill party
//   - Manual steps: Credit Note -> Cr party 400 / Dr expense -> Bill Adjustment -> Reference Type Agst -> bill -> Adjusted 400 -> F10 -> Save
//   - KB: onedrive Credit_Note_v1.0#2.3 and #2.4 (Agst reference, Adjusted Amount / Pending Amount footer, F10 Save)
//   - Case data bill 1000 / CN 400 replaced by the QA bill 1,120.00 (10 x 100 + 12% GST); expected outstanding 1,120 - 400 = 720
//   - Second line ledger: the sales ledger found by searching "Sale" (its exact name is not recorded in the specs)
// Expected:
//   - Credit note saves; bill outstanding 600; party ledger credit 400
// Sources: TC_COTH_177 (sale bill, outstanding columns), TC_CACC_153 (Credit Note menu, Cr party line), TC_CACC_157 (note against a bill: Bill Adjustment tick + F10, second line, save); backend/knowledge/accounts.yaml Credit Note
import { test, expect } from '../../lib/fixtures';

test('Credit note against a sale bill → QA GST Billing General → sale bill 10 x QA_Item_GST12 = 1,120.00 → Credit Note: Cr QA_Party_Debtor 400 → Bill Adjustment Agst Ref → tick the bill → F10 → Dr Sales → save → Outstanding of the bill 720 (1,120 - 400)', { tag: ['@TC_CACC_150', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_150', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Alt+N: new Sale Bill (Ask Party in Retail Billing = Ask in this company)
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Remember this new bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
  await app.sleep(1);
  // Type QA_Item_GST12 (opens the item list)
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
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.2);
  await app.assertVisible('#txt-salePurchaseRate-0');
  // Rate 100 (item default)
  await app.press('Enter');
  await app.sleep(1.2);
  await app.assertVisible('#txt-discount1-0');
  // Next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-itemLinkID-1');
  // Invoice Value 1,120.00 (10 x 100 + 12% GST)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,120.00")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment (when on): SAVE as credit
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  // Bill Adjustment (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Print window = bill saved
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the party list of the next new bill
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Credit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Credit Note"]');
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
  // Create/F2: new Credit Note
  await app.press('F2');
  await app.waitText('Credit Note Voucher');
  await app.sleep(2);
  // First line (Cr): Account cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Type the party name (the ledger list opens)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.press('a');
  await app.press('r');
  await app.press('t');
  await app.press('y');
  await app.press('_');
  await app.press('D');
  await app.waitText('Total No of Ledgers');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2);
  // Cr 400 on the party
  await app.assertVisible('#txt-crAmount-0');
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '400');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type Agst Ref (the default for a picked bill)
  await app.assertText('Agst Ref');
  // Bill {ctx.bno} balance 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][contains(normalize-space(.),"1,120.00")]', { note: 'Bill {ctx.bno} balance 1,120.00' });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]]', { insideModal: true });
  // Tick the bill
  await app.press('Space');
  await app.sleep(1.5);
  // Adjusted 400.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(.),"400.00")]');
  // F10 saves the adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  // Line 2 (Dr): the sales ledger
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Sale', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][starts-with(normalize-space(),"Sale")]', { insideModal: true, note: 'Pick the Sale(s) ledger' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(normalize-space(.),"400.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.waitText('QA_Party_Debtor');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Party_Debtor"]');
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(2);
  // Adjusted 400 on the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Adjustment" and starts-with(normalize-space(.),"400")]');
  // Outstanding 720 = 1,120 - 400
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"720")]');
  await app.screenshot('TC_CACC_150');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
