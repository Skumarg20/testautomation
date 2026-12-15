// TC_ACC_161: Advance + Receipt + Sale Return Mixed
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-095
//   - Scenario: Bill Amount = ₹1,000 / Advance = ₹300 / Receipt = ₹200 / Sale Return = ₹400
// Expected:
//   - Outstanding: 100
//   - Advance: 0
// Destructive: yes
// spec-hash: bf470bb723d6447c
import { test, expect } from '../../lib/fixtures';

test('Advance + Receipt + Sale Return Mixed → in QA GST Billing General → set Mode of Payment required in Sale = Yes → pick QA_C161_ → save → pick QA_Item_Exempt → open Sale Return → Outstanding: 100', { tag: ['@TC_ACC_161', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_161', createsData: true });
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
  // Create/F2 in Select Party
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New customer only for this case
  await app.fill('#txtlegername', 'QA_C161_{now}', { insideModal: true });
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
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C161_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C161_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C161_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('3', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 300
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Advance
  await app.select('#drpRefType', 'Advance', { optional: true });
  // Save the adjustment (all advance)
  await app.press('F10');
  await app.sleep(2);
  // Proceed: amount into Advance (if asked)
  await app.clickText('Proceed', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Bill Adjustment")]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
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
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C161_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C161_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C161_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_C161_{now}');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'a');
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
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '20');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 1000
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,000.00")]');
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
  await app.press('Alt+r');
  await app.sleep(4);
  // Close the empty receipt: Receipt Voucher List
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Receipt Voucher List');
  await app.sleep(2);
  // This Week
  await app.click('#txtthisweek', { optional: true });
  await app.sleep(3);
  // Edit the advance receipt (ADV)
  await app.click('xpath=(//div[@role="row"][contains(.,"QA_C161_{now}")][contains(.,"300.00") or contains(.,"300.00")]//button[contains(@class,"edit")])[1]');
  await app.sleep(4);
  // Modify
  await app.press('F3', { optional: true });
  await app.sleep(2);
  // Party amount cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount" or @col-id="tmpAmount" or @col-id="crAmount"])[1]');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { optional: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Agst Ref lists the bills
  await app.select('#drpRefType', 'Agst Ref', { optional: true });
  await app.sleep(2);
  // Select bill a
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.a}"]]//span[contains(@class,"checkbox")]', { insideModal: true, note: 'Select bill a' });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  // Save the modified receipt
  await app.press('F10');
  // Receipt saved/updated
  await app.waitText('Successfully');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C161_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C161_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C161_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('2', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 200
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Select bill a
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.a}"]]//span[contains(@class,"checkbox")]', { insideModal: true, note: 'Select bill a' });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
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
  await app.openScreen('sale_return');
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C161_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C161_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C161_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Returns of Bills');
  // Manual return (no bill reference)
  await app.press('Escape');
  await app.sleep(2);
  // Item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', 'QA_Item_Exempt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(4);
  // Qty 8 (return 400)
  await app.fill('#txt-quantity-0', '8', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate
  await app.press('Enter');
  await app.sleep(2);
  // Disc
  await app.press('Enter');
  await app.sleep(2);
  // Return value 400
  await app.assertVisible('xpath=//div[contains(.,"Invoice Value") and contains(.,"400.00")]');
  // Save the return
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Refund 0: SAVE
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Select bill a
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.a}"]]//span[contains(@class,"checkbox")]', { insideModal: true, note: 'Select bill a' });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  await app.clickText('Proceed', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.waitText('QA_C161_{now}');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_C161_{now}"]');
  await app.sleep(1);
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill a outstanding 100
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.a}"]]//div[@col-id="Outstanding" and starts-with(translate(normalize-space(.),",",""),"100")]');
  // No negative / credit (advance) row
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Outstanding" and (starts-with(normalize-space(.),"-") or contains(.,"Cr"))]');
  await app.screenshot('TC_ACC_161');
});
