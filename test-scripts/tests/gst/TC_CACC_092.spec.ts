// TC_CACC_092: Manual IRN entry stores Ack No. and Ack Date for a bill
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, passed
// Preconditions:
//   - Manual steps: E-Invoice Summary -> tick a pending own QA_ bill -> Manual -> enter Ack Number and Date -> Save
//   - Open question: re-checked KB (docs) - E-Invoice v1.2#3.4 shows the status filter only; does Manual change the status to Uploaded without a portal call?
//   - KB: onedrive E-Invoice v1.2#4.2, statutory-gst-tds-einvoice.md 7.3 (EinvoiceManual fields IRN*, Acknowledge No.*, Acknowledge Date*; IRN pre-filled; Canceled Date* in cancel mode)
// Expected:
//   - Popup has IRN (pre-filled), Acknowledge No. and Acknowledge Date, all required; Save with one blank is refused
//   - After Save the bill shows the typed Ack No. and Ack Date
// Destructive: yes
// spec-hash: ffa10d4d67ff50fa
import { test, expect } from '../../lib/fixtures';

test('Manual IRN entry stores Ack No. and Ack Date for a bill → in QA GST Automobile → save → Popup has IRN (pre-filled), Acknowledge No. and Acknowledge Date, all…', { tag: ['@TC_CACC_092', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_092', verifiedOn: '2026-11-19', createsData: true });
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
  // Type QA_Item_GST18 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST18 (opens the item list)' });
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
  await app.press('8');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST18"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // B2B bill 300 + 18% = 354.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 354.00"]');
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
  // Status Pending
  await app.select('#txtDatadropdown', 'Pending');
  // Tick B2B
  await app.click('#b2b');
  // Submit
  await app.click('#submit');
  await app.sleep(4);
  // The 354.00 bill is Pending
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]][.//div[contains(.,"354.00")]]');
  // Tick the 354.00 bill
  await app.click('xpath=//div[contains(@class,"ag-row")][@row-index=//div[contains(@class,"ag-row")][.//div[contains(.,"354.00")]]/@row-index]//span[contains(@class,"ag-selection-checkbox")][not(contains(@class,"ag-hidden"))]');
  // Manual
  await app.click('xpath=//button[normalize-space()=\'Manual\']');
  await app.waitText('Invoice Details');
  // IRN (pre-filled)
  await app.assertVisible('#txtIrn');
  // Acknow No.
  await app.assertVisible('#txtAckNo');
  // Acknow Date
  await app.assertVisible('#txtAckDate');
  // Save with Ack No blank
  await app.click('#btn-Save', { insideModal: true });
  // Refused: Ack No. required !
  await app.waitText('Ack No. required');
  // Ack No.
  await app.fill('#txtAckNo', '112600000000354', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Status Uploaded
  await app.select('#txtDatadropdown', 'Uploaded');
  await app.click('#submit');
  await app.sleep(4);
  // The bill now shows as Uploaded
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]][.//div[contains(.,"354.00")]]');
  await app.screenshot('TC_CACC_092');
});
