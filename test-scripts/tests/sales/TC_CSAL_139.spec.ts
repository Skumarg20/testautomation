// TC_CSAL_139: Filter by series, bill number range and party
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, list, filter, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> Filter -> Multi Series, Bill No. From-To, Party -> Ok -> Submit
//   - KB: careportal:308620
// Expected:
//   - List shows only bills of that series, range and party
// Destructive: yes
// spec-hash: 57b1640d22703cb8
import { test, expect } from '../../lib/fixtures';

test('Filter by series, bill number range and party → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → List shows only bills of that series, range and party', { tag: ['@TC_CSAL_139', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_139', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Remember this bill's number
  await app.readValue('input[formcontrolname="entryNo"]', 'b');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate 119
  await app.press('Control+a');
  await app.press('1');
  await app.press('1');
  await app.press('9');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Invoice Value 119.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"119.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Today's list shows the new bill
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b}"]]');
  // ...and the previous bill
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b-1}"]]');
  // F10 Filter
  await app.press('F10');
  await app.waitText('GST Invoice Filters');
  await app.sleep(1);
  // Multi Series: Default
  await app.select('#txtmultiseriesform', 'Default');
  // Bill No. From
  await app.fill('#txtEntryNo', '{ctx.b}', { insideModal: true });
  // Bill No. To
  await app.fill('#txtEntryNoTo', '{ctx.b}', { insideModal: true });
  // Party: open the Ledger List
  await app.press('Space', { target: 'xpath=//ngb-modal-window//button[@id="spanCont"]', note: 'Party: open the Ledger List' });
  await app.waitText('Ledger List');
  await app.sleep(1);
  // Tick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Party_Debtor"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Ok
  await app.click('xpath=//ngb-modal-window[contains(.,"Ledger List")]//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(1);
  // Party filter: QA_Party_Debtor
  await app.assertVisible('xpath=//ngb-modal-window//button[@id="spanCont"][contains(.,"QA_Party_Debtor")]');
  // Submit
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Submit"]', { insideModal: true });
  await app.sleep(3);
  // Bill {ctx.b} (in range) is listed
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b}"]]');
  // its amount 119.00
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id][contains(.,"119.00")]]');
  // Bill {ctx.b-1} (outside the range) is not listed
  await app.assertNotVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b-1}"]]');
  await app.screenshot('TC_CSAL_139');
});
