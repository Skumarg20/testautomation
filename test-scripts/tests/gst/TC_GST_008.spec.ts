// TC_GST_008: Bill to an unregistered party (no GSTIN) is not listed under B2B
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-08
// Expected:
//   - A bill to a party without GSTIN is not listed in E-Invoice Summary (B2B)
// Destructive: yes
// spec-hash: 0abe2caa57d202a3
import { test, expect } from '../../lib/fixtures';

test('Bill to an unregistered party (no GSTIN) is not listed under B2B → in QA GST Mobile Trade → save → A bill to a party without GSTIN is not listed in E-Invoice Summary (B…', { tag: ['@TC_GST_008', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_008', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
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
  // Qty 6
  await app.press('6');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill to the unregistered QA_Party_Debtor: 630.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 630.00"]');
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
  // B2B bills of the registered party are listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  // The bill of the unregistered party is not listed
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]]');
  await app.screenshot('TC_GST_008');
});
