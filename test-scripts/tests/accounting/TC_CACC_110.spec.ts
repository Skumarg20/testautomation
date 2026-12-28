// TC_CACC_110: Short Amount in a receipt reduces the bill by received plus short amount
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, calculation, unverified, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > Short Amount Required = Yes (crawl: Yes on chemist)
//   - Data: bill of 1000
//   - Manual steps: Receipt 990, Short Amount 10, adjust to the bill
//   - Open question: re-checked KB (docs) - nothing on the ledger used for the short amount.
//   - KB: careportal:297051 (Short Amount field in payment voucher)
//   - Case data bill 1000 / receipt 990 / short 10 replaced by the QA bill: 10 x 100 + 12% GST = 1,120.00, receipt 1,110 + short 10 = 1,120 (short 10 = the limit TC_CACC_112 accepts)
// Expected:
//   - Bill balance becomes 0; party ledger credited 1000 (990 + 10 short)
// Sources: TC_COTH_177 (sale bill, receipt, bill adjustment, outstanding), TC_CACC_112 (Short amount box #txt-crAmount-0, limit 10 accepted), TC_COTH_176 (cleared bill not listed); backend/knowledge/control_room.yaml (Short Amount Required, qa all Yes)
import { test, expect } from '../../lib/fixtures';
import { clearDisc1 } from '../../lib/outstandingSteps';

test('Short Amount in a receipt → QA GST Billing General, Short Amount Required = Yes → sale bill 10 x QA_Item_GST12 = 1,120.00 → Receipt 1,110 + Short Amount 10 → adjust to the bill → save → Outstanding: bill fully cleared (1,110 + 10 = 1,120)', { tag: ['@TC_CACC_110', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_110', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Short Amount Required = Yes');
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
  // Disc 1 stays empty: clear an item discount the item may come with
  await clearDisc1(app);
  // Next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-itemLinkID-1');
  // Invoice Value 1,120.00 (10 x 100 = 1,000 + GST 12% 120)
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
  // Open Receipt (Alt+R)
  await app.press('Alt+R');
  await app.waitText('Receipt Voucher');
  await app.sleep(3);
  // List opened: Create
  await app.press('F2', { ifText: 'Receipt Voucher List' });
  await app.sleep(2);
  // Mode: keep Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Space in the ledger cell opens the ledger list
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Space in the ledger cell opens the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '1110');
  // Received 1,110
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '10');
  // Short Amount 10
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Bill {ctx.bno} balance 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][contains(normalize-space(.),"1,120.00")]', { note: 'Bill {ctx.bno} balance 1,120.00' });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]]', { insideModal: true });
  // Tick the bill
  await app.press('Space');
  await app.sleep(1.5);
  // Adjusted = received + short = 1,110 + 10 = 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"1,120.00")][1]');
  await app.screenshot('TC_CACC_110_adjust');
  // Save the bill adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Save the receipt
  await app.press('F10');
  await app.waitText('Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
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
  // Bill balance 0: the bill is no longer outstanding
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]');
  await app.screenshot('TC_CACC_110');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
