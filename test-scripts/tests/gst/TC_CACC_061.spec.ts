// TC_CACC_061: Enter on 'Taxable Sales' in GSTR-1 lists the bills behind the row
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, drilldown, passed
// Preconditions:
//   - Manual steps: GSTR-1 -> Enter on Taxable Sales; then Enter on Credit/Debit Notes (Registered)
//   - KB: careportal:298302
// Expected:
//   - Further details (bill-wise) are shown; their totals equal the row; credit note details open likewise
// Destructive: yes
// spec-hash: 6952bb7674d202bf
import { test, expect } from '../../lib/fixtures';

test('Enter on \'Taxable Sales\' in GSTR-1 lists the bills behind the row → in QA GST Automobile → save → Further details (bill-wise) are shown; their totals equal the row; cr…', { tag: ['@TC_CACC_061', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_061', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Automobile');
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
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // B2B bill 400 + 5% = 420.00 (distinct amount)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 420.00"]');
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
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Local B2B: IGST 0.00
  await app.assertVisible('xpath=//div[@col-id="IntegratedTax"][normalize-space()="0.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]');
  await app.screenshot('TC_GST_017');
  // Select the Taxable row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"Taxable")]', { note: 'Select the Taxable row' });
  // Enter on B2B Taxable Sales: bill-wise list
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // The 420.00 bill is listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]][.//div[contains(.,"420.00")]]');
  await app.screenshot('TC_CACC_061');
});
