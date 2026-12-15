// TC_CACC_124: Advance receipt adjusted in the next sale bill via Agst Ref
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, sales, outstanding, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ advance receipt of 4000 from a party
//   - Manual steps: Sale bill for the party -> load item -> Tab while saving -> Bill Adjustment -> Reference Type Agst Ref -> tick the advance -> Save
//   - KB: careportal:308692
// Expected:
//   - The advance is adjusted against the new bill; bill outstanding = bill amount - 4000
// Destructive: yes
// spec-hash: f5a3e3e7b73409ae
import { test, expect } from '../../lib/fixtures';

test('Advance receipt adjusted in the next sale bill via Agst Ref → in QA GST Billing General → The advance is adjusted against the new bill; bill outstanding = bill…', { tag: ['@TC_CACC_124', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_124', createsData: true });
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
  await app.fill('#txtlegername', 'QA_C124_{now}', { insideModal: true });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C124_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C124_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C124_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('4', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 4000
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_C124_{now}', { insideModal: true });
  await app.sleep(2.5);
  // QA_C124_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_C124_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_C124_{now}');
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
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '100');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 5000
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"5,000.00")]');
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
  // Bill Adjustment lists the advance
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await app.assertVisible('#drpRefType');
  // Select the 4000 advance
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[@role="gridcell" and contains(.,"4,000.00")]]//span[contains(@class,"checkbox")])[1]', { insideModal: true, note: 'Select the 4000 advance' });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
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
  await app.waitText('QA_C124_{now}');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_C124_{now}"]');
  await app.sleep(1);
  // Bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill a outstanding 1000
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.a}"]]//div[@col-id="Outstanding" and starts-with(translate(normalize-space(.),",",""),"1000")]');
  // No negative / credit (advance) row
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Outstanding" and (starts-with(normalize-space(.),"-") or contains(.,"Cr"))]');
  await app.screenshot('TC_CACC_124');
});
