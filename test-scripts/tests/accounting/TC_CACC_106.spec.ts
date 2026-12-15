// TC_CACC_106: Bill Adjustment search box filters bills by bill number
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, search, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: party with five pending bills
//   - KB: e2e_scripts outstanding-advance.md (#SearchBox in Bill Adjustment)
// Expected:
//   - Typing a bill number shows only that bill; clearing shows all
// Destructive: yes
// spec-hash: c5184a3bcaf54260
import { test, expect } from '../../lib/fixtures';

test('Bill Adjustment search box filters bills by bill number → in QA GST Billing General → set Mode of Payment required in Sale = Yes → save → Typing a bill number shows only that bill; clearing shows all', { tag: ['@TC_CACC_106', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_106', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Saving a bill opens Mode Of Payment (runner restores)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item (may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open Select Item (may already be open)' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Exempt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Exempt")]');
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 100
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  // SAVE in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (if it opens): Save as proposed
  await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Bill Adjustment")]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Saved; Print popup
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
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
  // Search the bill number
  await app.fill('#SearchBox1', '{ctx.b}', { insideModal: true });
  await app.sleep(2);
  // The bill is shown
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b}"]');
  // Other bills hidden
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="cus_invoiceNo" and normalize-space()!="{ctx.b}" and normalize-space()!=""]');
  // Clear the search
  await app.fill('#SearchBox1', '', { insideModal: true });
  await app.sleep(2);
  // All bills shown again
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="cus_invoiceNo" and normalize-space()!="{ctx.b}" and normalize-space()!=""]');
  await app.screenshot('TC_CACC_106');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
