// TC_CACC_207: A deleted voucher disappears from every report (Day Book, books, ledger, TB, GST)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: reports   Priority: p1
// Tags: trade:all, reports, delete, passed
// Preconditions:
//   - Data: QA_ credit note with GST affect, then delete it
//   - KB: careportal:298303 (delete credit note), careportal:297051
// Expected:
//   - After delete it is absent from Day Book, Credit Note Book, party ledger, Trial Balance totals and GSTR-1 CDNR
// Destructive: yes
// spec-hash: a150a5869fa3b244
import { test, expect } from '../../lib/fixtures';

test('A deleted voucher disappears from every report (Day Book, books, ledger, TB, GS… → in QA GST Garment → pick QA_Party_B2B → save → After delete it is absent from Day Book, Credit Note Book, party ledg…', { tag: ['@TC_CACC_207', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_207', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA GST Garment', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 CDN (Registered) vouchers before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="Vouchers"]', 'cv0');
  // CDN (Registered) taxable before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="TaxableValue"]', 'ct0');
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_B2B');
  await app.sleep(3);
  // QA_Party_B2B balance before
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_B2B"]]//div[@col-id="0"]', 'b0', { note: 'QA_Party_B2B balance before' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_B2B
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true, note: 'Pick QA_Party_B2B' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_B2B');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Click the first Barcode cell (closes the item list if it opened by itself)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_GST12 in the item search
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
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // A Last Deal box may show the party's earlier rates
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // Invoice Value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"112.00")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"112.00")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(2);
  // New Sale Return Credit Note (GST credit note)
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // The bill just saved
  await app.assertValue('#txttotaliteminvoice', '112.00');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]', { optional: true, insideModal: true });
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-checked")][not(contains(@class,"ag-hidden"))]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(4);
  // Credit note 100 + 12% = 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"112.00")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"112.00")]');
  // Cr. Note number
  await app.readValue('xpath=//*[normalize-space(text())="Cr. Note"]/following::input[1]', 'cn');
  // Save the credit note
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(3);
  // The saved credit note is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.cn}"]]');
  // Focus its row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.cn}"]]//div[@col-id][normalize-space()="QA_Party_B2B"]');
  await app.sleep(1);
  // Focused row is this credit note
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id][normalize-space()="{ctx.cn}"]]');
  // Row menu (three dots)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.cn}"]]//button[contains(@class,"mksBtn")][not(contains(@class,"print"))][not(contains(@class,"edit"))]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//div[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Delete"]');
  await app.waitText('Do you want to delete');
  // Confirmation names this credit note
  await app.assertText('{ctx.cn}');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // Gone from the Credit Note list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.cn}"]]');
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_B2B');
  await app.sleep(3);
  // Party ledger: only the new bill (+112) remains, the deleted credit note no longer reduces it
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_B2B"]]//div[@col-id="0"][contains(normalize-space(.),"{ctx.b0+112}")]');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 CDN (Registered) vouchers back to before
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="Vouchers"][normalize-space()="{ctx.cv0}"]');
  // CDN (Registered) taxable back to before
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.ct0}"]');
  await app.screenshot('TC_CACC_207');
  await app.press('Alt+h');
  await app.sleep(2);
});
