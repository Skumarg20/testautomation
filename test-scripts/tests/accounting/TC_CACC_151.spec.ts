// TC_CACC_151: Editing a credit note amount keeps it on the Credit side (MB-039718)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, edit, regression, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ sale bill 1000; credit note 400 against it
//   - Manual steps: open the credit note -> Modify -> 700 -> Save -> party ledger
//   - KB: jira:MBC-18392
// Expected:
//   - Ledger shows 700 Cr for the credit note; no Dr entry is created
// Sources: TC_CACC_150 (this set: bill + credit note), TC_CACC_130 (list row tmp_ledgername/tmp_amount, Enter, F3 Modify, Update F10); jira:MBC-18392
// FIXME: The party ledger report steps (where the credit note shows 700 Cr / no Dr) and how Bill Adjustment behaves when the amount is modified are not recorded in any spec or knowledge file; the steps up to Modify are written
import { test, expect } from '../../lib/fixtures';

test('Editing a credit note amount (MB-039718) → QA GST Billing General → sale bill 1,120.00 → Credit Note 400 against it → open it from the list → F3 Modify → 700 → Update → credit note listed at 700 → party ledger shows 700 Cr and no Dr entry', { tag: ['@TC_CACC_151', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'The party ledger report steps (where the credit note shows 700 Cr / no Dr) and how Bill Adjustment behaves when the amount is modified are not recorded in any spec or knowledge file; the steps up to Modify are written');
  app.meta({ id: 'TC_CACC_151', createsData: true });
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
  // Our credit note (QA_Party_Debtor, 400.00)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="tmp_amount" and contains(.,"400.00")]])[1]//div[@col-id="tmp_ledgername"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.click('role=button:F3 Modify');
  await app.sleep(2);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '700');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  // Bill Adjustment (if it opens again): adjust 700 to the bill
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="drAmount"])[1]');
  await app.press('Control+a', { target: '#txt-drAmount-1' });
  await app.fill('#txt-drAmount-1', '700');
  await app.press('Enter', { target: '#txt-drAmount-1' });
  // Update
  await app.press('F10');
  await app.waitText('updated successfully');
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
  // Credit note listed at 700.00, not 400.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="tmp_amount" and contains(.,"700.00")]]');
  await app.screenshot('TC_CACC_151');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
