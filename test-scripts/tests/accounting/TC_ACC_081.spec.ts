// TC_ACC_081: One Receipt Adjusted to Two Bills
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-015
//   - Scenario: Bill-1 = ₹600 / Bill-2 = ₹400 / Receipt = ₹1,000
//   - Manual steps: Adjust receipt to both bills
// Expected:
//   - Outstanding: 0
//   - Advance: 0
// Destructive: yes
// spec-hash: 61bf90962d6cecfe
import { test, expect } from '../../lib/fixtures';

test('One Receipt Adjusted to Two Bills → in QA Garment → pick QA_OA_081_ → save → Outstanding: 0', { tag: ['@TC_ACC_081', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_081', createsData: true });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of this bill
  await app.readValue('[formcontrolname="entryNo"]', 'bA');
  await app.click('[formcontrolname="ledgerName"]', { optional: true });
  // Open Select Party (it may already be open)
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', optional: true, note: 'Open Select Party (it may already be open)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New Bill-By-Bill customer for this case
  await app.fill('#txtlegername', 'QA_OA_081_{now}', { insideModal: true });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_OA_081_{now}', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OA_081_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_OA_081_{now}');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list (it may already be open)' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA Outstanding Exempt Item', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA Outstanding Exempt Item"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 600
  await app.fill('#txt-salePurchaseRate-0', '600');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  // Bill amount 600.00 (0% GST item)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"600.00") or contains(.,"600.00")]');
  await app.clickText('Bill No.');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 when the first stops on a footer box
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash 0 = credit bill
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '0', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  // SAVE in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment (if shown): Save as proposed
  await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Bill Adjustment")]]//button[contains(normalize-space(.),"Save")]', { optional: true, insideModal: true });
  // Saved; print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of this bill
  await app.readValue('[formcontrolname="entryNo"]', 'bB');
  await app.click('[formcontrolname="ledgerName"]', { optional: true });
  // Open Select Party (it may already be open)
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', optional: true, note: 'Open Select Party (it may already be open)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_OA_081_{now}', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OA_081_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_OA_081_{now}');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list (it may already be open)' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA Outstanding Exempt Item', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA Outstanding Exempt Item"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 400
  await app.fill('#txt-salePurchaseRate-0', '400');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  // Bill amount 400.00 (0% GST item)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00") or contains(.,"400.00")]');
  await app.clickText('Bill No.');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 when the first stops on a footer box
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash 0 = credit bill
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '0', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  // SAVE in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  await app.sleep(2);
  // Bill Adjustment (if shown): Save as proposed
  await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Bill Adjustment")]]//button[contains(normalize-space(.),"Save")]', { optional: true, insideModal: true });
  // Saved; print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_OA_081_{now}', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_OA_081_{now}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OA_081_{now}"]', { insideModal: true, note: 'Pick QA_OA_081_{now}' });
  await app.press('Enter');
  await app.sleep(2);
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Tick bill {ctx.bA} (adjust 600)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.bA}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Tick bill {ctx.bB} (adjust 400)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.bB}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 1000.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"1000.00")][1]');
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
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.sleep(5);
  // Party has no outstanding: not listed (zero-balance rows dropped)
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_OA_081_{now}"]', { note: 'Party has no outstanding: not listed (zero-balance rows dropped)' });
  await app.screenshot('TC_ACC_081_os');
});
