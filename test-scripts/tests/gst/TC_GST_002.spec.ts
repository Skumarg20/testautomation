// TC_GST_002: This Year + All + B2B + CDNR
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-02 (LIVE)
//   - Data: QA_Party_Registered with GSTIN; the bill is created by the steps
// Expected:
//   - This Year + All + B2B + CDNR lists the B2B bill of the registered QA party with GSTIN, date, number and amounts
// Destructive: yes
// spec-hash: 864d8e3e51a44877
import { test, expect } from '../../lib/fixtures';

test('This Year + All + B2B + CDNR → in QA GST Mobile Trade → save → This Year + All + B2B + CDNR lists the B2B bill of the registered QA…', { tag: ['@TC_GST_002', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_002', verifiedOn: '2026-11-18', createsData: true });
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
  await app.screenshot('TC_GST_002');
});
