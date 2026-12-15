// TC_GST_033: Edit/delete a bill in the period then the report
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-17 (question)
// Expected:
//   - GSTR-1 follows the change: a deleted bill disappears from B2C(Small) for the period
// Destructive: yes
// spec-hash: 3eca82b59c244be3
import { test, expect } from '../../lib/fixtures';

test('Edit/delete a bill in the period then the report → in QA GST Pharma Distribution → save → GSTR-1 follows the change: a deleted bill disappears from B2C(Small)…', { tag: ['@TC_GST_033', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_033', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
  // Remember this bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB5"]');
  // Take batch QAB5
  await app.press('Enter', { note: 'Take batch QAB5' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  // Let the last-deal panel settle
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  // Qty 3 typed
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Tax Info: IGST 15.00
  await app.assertVisible('xpath=//div[normalize-space()="IGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="15.00"]');
  // Bill of 315.00 (300 + IGST 15)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 315.00"]');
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
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Select the B2C(Small) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]', { note: 'Select the B2C(Small) row' });
  // Enter: bill-wise details of B2C(Small)
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // The new 315.00 bill {ctx.bno} of QA_Party_Interstate is in GSTR-1 B2C(Small)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Interstate"]][.//div[normalize-space()="315.00"]][.//div[contains(.,"{ctx.bno}")]]');
  await app.press('Escape');
  await app.sleep(1);
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Row of bill {ctx.bno} (315.00) is listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="totaliteminvoice"][contains(.,"315.00")]][.//div[@col-id="entryNo"][contains(.,"{ctx.bno}")]]');
  // Click the row of bill {ctx.bno} (315.00) to focus it
  await app.click('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="totaliteminvoice"][contains(.,"315.00")]][.//div[@col-id="entryNo"][contains(.,"{ctx.bno}")]]//div[@col-id="totaliteminvoice"]');
  await app.sleep(1);
  // The focused row is bill {ctx.bno} (315.00)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[contains(@class,"ag-cell-focus")]][.//div[@col-id="totaliteminvoice"][contains(.,"315.00")]][.//div[@col-id="entryNo"][contains(.,"{ctx.bno}")]]');
  // Row menu (three dots) of the focused row
  await app.click('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="totaliteminvoice"][contains(.,"315.00")]][.//div[@col-id="entryNo"][contains(.,"{ctx.bno}")]]//div[@col-id="1"]//button[3]');
  // Delete
  await app.click('xpath=//a[contains(@class,"dropdown-item")][contains(.,"Delete")]');
  // App asks to confirm
  await app.waitText('Do you want to delete this');
  // The confirmation names bill {ctx.bno}
  await app.assertText('Bill No.- {ctx.bno}');
  // Yes, delete
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // Bill {ctx.bno} is gone from the list
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="totaliteminvoice"][contains(.,"315.00")]][.//div[@col-id="entryNo"][contains(.,"{ctx.bno}")]]');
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
  // Select the B2C(Small) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]', { note: 'Select the B2C(Small) row' });
  // Enter: bill-wise details of B2C(Small)
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // After the delete the bill is gone from GSTR-1 B2C(Small)
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Interstate"]][.//div[normalize-space()="315.00"]][.//div[contains(.,"{ctx.bno}")]]');
  await app.screenshot('TC_GST_033');
});
