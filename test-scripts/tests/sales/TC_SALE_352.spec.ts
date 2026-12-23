// TC_SALE_352: Edit a saved bill, change quantity, totals recalc and GSTR-1 follows
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, unverified, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-22 (question)
// Expected:
//   - After modifying a saved bill (qty 3 -> 2 at 107, 12%) the bill total is recalculated (CGST/SGST 12.84, saved 240.00 after round-off) and GSTR-1 B2C(Small) shows the modified taxable value (+214.00) with one voucher, not the original 321.00 or a duplicate
// Destructive: yes
// spec-hash: a586f3abb47dcc30
import { test, expect } from '../../lib/fixtures';

test('Edit a saved bill, change quantity, totals recalc and GSTR-1 follows → in QA GST Garment → save → After modifying a saved bill (qty 3 -> 2 at 107, 12%) the bill total…', { tag: ['@TC_SALE_352', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_352', verifiedOn: '2026-11-20', createsData: true });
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
  // GSTR-1 B2C(Small) taxable before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"]', 'tx0');
  // B2C(Small) vouchers before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"]', 'v0');
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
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
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 107
  await app.press('1');
  await app.press('0');
  await app.press('7');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // 3 x 107 = 321 + 12% = 359.52
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"359.52")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"359.52")]');
  // Bill No.
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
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
  // Sale list
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // Saved: 360.00 (rounded)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][contains(.,"360.00")]');
  // Row of this bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  // Edit (pencil)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(5);
  // Saved bill opens for modification
  await app.assertValue('input[formcontrolname="entryNo"]', '{ctx.bno}');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+a');
  // Qty 3 -> 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // Tax recalculated: 214 x 6% = 12.84 each
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"12.84")]');
  // Save the modified bill
  await app.press('F10');
  // Print window = saved
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(3);
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // List: 2 x 107 + 12% = 239.68 -> 240.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][contains(.,"240.00")]');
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
  // GSTR-1 B2C(Small) taxable = before + 214.00 (the modified value, not 321)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.tx0+214}"]');
  // One more voucher (no duplicate)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"][normalize-space()="{ctx.v0+1}"]');
  await app.screenshot('TC_SALE_352');
  await app.press('Alt+h');
  await app.sleep(2);
});
