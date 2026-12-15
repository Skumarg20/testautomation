// TC_CACC_090: E-Invoice Summary grid shows Serial No., Customer, GSTIN, Tax Type, Invoice Type, Invoice Date
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, app_defect
// Preconditions:
//   - KB: onedrive E-Invoice v1.2#4.2 (grid format), e2e_scripts e-invoice.md
// Expected:
//   - Columns as in the design: Serial No. (auto), Name of the Customer, GSTIN, Tax Type, Invoice Type, Invoice Date, Invoice No, Bill Amount, Taxable Value, Tax Amount
// Known issue: yes
// Destructive: yes
// spec-hash: 5ab43ac7977b1665
import { test, expect } from '../../lib/fixtures';

test('E-Invoice Summary grid shows Serial No., Customer, GSTIN, Tax Type, Invoice Typ… → in QA GST Mobile Trade → save → Columns as in the design: Serial No. (auto), Name of the Customer, GS…', { tag: ['@TC_CACC_090', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_090', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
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
  await app.press('5');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 7
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.sleep(1);
  // B2B bill of 735.00 (distinct amount)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 735.00"]');
  // Save
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open E-Invoice
  await app.clickText('E-Invoice', { exact: true });
  await app.waitText('E-Invoice Summary');
  // Period This Year
  await app.select('#txtdateType', 'This Year');
  // Status All
  await app.select('#txtDatadropdown', 'All');
  // Tick B2B
  await app.click('#b2b');
  // Tick CDNR
  await app.click('#cdnr');
  // Submit
  await app.click('#submit');
  await app.sleep(4);
  await app.assertText('Name of the Customer');
  await app.assertText('GSTIN');
  await app.assertText('Tax Type');
  await app.assertText('Invoice Date');
  await app.assertText('Invoice No');
  await app.assertText('Bill Amount');
  await app.assertText('Taxable Value');
  await app.assertText('Tax Amount');
  // Today's B2B bill: customer, GSTIN, amount listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]][.//div[normalize-space()="09AAACR1234A1Z1"]][.//div[contains(.,"735.00")]]');
  await app.screenshot('TC_CACC_090');
  // Design: Serial No. column
  await app.assertText('Serial No.');
  // Design: Invoice Type column
  await app.assertText('Invoice Type');
});
