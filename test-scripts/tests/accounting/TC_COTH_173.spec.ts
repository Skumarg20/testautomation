// TC_COTH_173: Daily flow 2: purchase bill posts supplier credit and payable outstanding
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, e2e, passed
// Preconditions:
//   - Data: TC_COTH_172 bill (1120 with GST)
//   - Manual steps: supplier ledger, Outstanding Payable, Purchase Register
//   - Data: purchase created by the steps (TC_COTH_172 bill not used)
// Expected:
//   - Saved purchase of 1000 + 120 GST credits the supplier with 1,120 (New Ref, payable) and appears in GSTR-2 with its tax
// Destructive: yes
// spec-hash: fa42bd88992db201
import { test, expect } from '../../lib/fixtures';

test('Daily flow 2: purchase bill posts supplier credit and payable outstanding → in QA GST Automobile → pick QA_Supplier_Reg → save → Saved purchase of 1000 + 120 GST credits the supplier with 1,120 (New…', { tag: ['@TC_COTH_173', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_173', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Automobile');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search 'QA_Supplier_Reg'
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(2.5);
  // Read the supplier balance now (was fixed: 19,960.00 Cr; it grows every time a purchase is saved)
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'supplier_bal_0', { note: 'Read the supplier balance now (was fixed: 19,960.00 Cr; it grows every time a purchase is saved)' });
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // GSTR-2 B2B CGST for today before the bill
  await app.readValue('xpath=//div[@col-id="TotalTaxCentralTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][starts-with(normalize-space(translate(.," "," ")),"B2B Invoices")]]/@row-index]]', 'gstr2_cgst_0');
  // Back to the ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No. - new for every run (a supplier invoice number cannot repeat; a fixed QAA173 was refused on the 2nd run)
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA{now}', { insideModal: true });
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST12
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
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Tax Info: CGST 60.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Tax Info: SGST 60.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Bill 1000 + 120 GST = 1,120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,120.00")]');
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Bill Adjustment popup (it does not come every time)
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (only when the popup came)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Amount goes to a New Ref: Proceed (only when the popup came)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Save again (not needed when the bill is already saved and a new one opened)
  await app.press('F10', { unlessText: 'Select Party' });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+L');
  // Leave the new empty purchase
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.waitText('Ledger Master');
  // Search 'QA_Supplier_Reg'
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(2.5);
  // Read the supplier balance after the bill
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'supplier_bal_1', { note: 'Read the supplier balance after the bill' });
  // After: supplier credited by 1,120.00
  await app.assertSame('{ctx.supplier_bal_0} + 1120', '{ctx.supplier_bal_1}');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // GSTR-2 B2B CGST after the bill
  await app.readValue('xpath=//div[@col-id="TotalTaxCentralTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][starts-with(normalize-space(translate(.," "," ")),"B2B Invoices")]]/@row-index]]', 'gstr2_cgst_1');
  // GSTR-2 CGST went up by this bill's 60.00 (was fixed: 980 + 60 = 1040.00; other bills of the day change the total)
  await app.assertSame('{ctx.gstr2_cgst_0} + 60', '{ctx.gstr2_cgst_1}');
  await app.screenshot('TC_COTH_173');
});
