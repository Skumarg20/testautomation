// TC_MCAU_084: Edit Sale Bill: remove one IMEI; it returns to stock
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, trade:computer, sales, edit, stock, passed
// Preconditions:
//   - Data: saved sale with SN1, SN2
//   - Manual steps: Sale > Bill list -> Edit -> serial window -> untick SN2 -> OK -> Save
//   - KB: transaction-flow.md 7e (deletedRowItems in serial child components); 09 doc G9 (sale insert/update dispatch on ActionType)
//   - Data: QA_Item_IMEI_OP (serial item, group QA_Mobile_Grp); the steps add their own opening serials each run
// Expected:
//   - Bill qty 1; SN2 is offered again in a new sale
// Destructive: yes
// spec-hash: d4b511ae191d7be5
import { test, expect } from '../../lib/fixtures';

test('Edit Sale Bill: remove one IMEI; it returns to stock → in QA Mobile Trade → go to /dashboard → open Opening Stock → save → open Sale Bill → Bill qty 1; SN2 is offered again in a new sale', { tag: ['@TC_MCAU_084', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_084', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Master > Opening Balance > Stock (Store List)
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock (Store List)' });
  await app.sleep(2);
  // Main Store
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  // Open the store's item opening list
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  // Current opening qty of the serial item: this run's serials are QAOP<qty+1>-1, -2 (unique per run)
  await app.readValue('xpath=//div[@role="row"][.//*[normalize-space(text())="QA_Item_IMEI_OP"]]//div[@col-id="OpeningQty"]', 'op');
  // QA_Item_IMEI_OP
  await app.click('xpath=//*[normalize-space(text())="QA_Item_IMEI_OP"]');
  // Open its opening serial list
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers');
  await app.sleep(1);
  // Item Qty 2
  await app.fill('#qty', '2', { insideModal: true });
  // Starting Serial No.
  await app.fill('#startAutoNo', 'QAOP{ctx.op+1}-1', { insideModal: true });
  // Save (generate)
  await app.click('#save', { insideModal: true });
  await app.sleep(2);
  // Opening serial QAOP{ctx.op+1}-1 generated
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="QAOP{ctx.op+1}-1"]]');
  // Opening serial QAOP{ctx.op+1}-2 generated
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="QAOP{ctx.op+1}-2"]]');
  // F10 Save the item opening
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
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
  // Space in Party Name opens the Select Party window
  await app.press('Space', { note: 'Space in Party Name opens the Select Party window' });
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
  await app.waitText('QA_Item_IMEI_OP');
  // Pick QA_Item_IMEI_OP (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_OP"]', { insideModal: true, note: 'Pick QA_Item_IMEI_OP (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Tick QAOP{ctx.op+1}-1
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Tick QAOP{ctx.op+1}-2
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-2"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 2
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="2"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 2.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]');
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
  // Click this run's bill row (focus it)
  await app.click('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b}"]]');
  await app.sleep(1);
  // The focused row is bill {ctx.b}
  await app.assertVisible('xpath=//div[@role="row" and @row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.b}"]][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected") or .//*[contains(@class,"ag-cell-focus")]]');
  // Open the bill
  await app.press('Enter');
  await app.waitText('Modify');
  await app.sleep(2);
  // Bill {ctx.b} is open
  await app.assertValue('input[formcontrolname="entryNo"]', '{ctx.b}');
  // F3 Modify
  await app.press('F3');
  await app.sleep(4);
  // Double-click the product of line 1
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1.5);
  // Enter on the product opens its serial window
  await app.press('Enter');
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // QAOP{ctx.op+1}-1 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]/span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // QAOP{ctx.op+1}-2 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-2"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]/span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // Selected Serial No: 2
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="2"]]');
  // Untick QAOP{ctx.op+1}-2
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-2"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // QAOP{ctx.op+1}-2 is not ticked
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-2"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]/span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // QAOP{ctx.op+1}-1 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]/span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the modified bill
  await app.press('F10');
  // Saved: the Print window opens
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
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
  // Space in Party Name opens the Select Party window
  await app.press('Space', { note: 'Space in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI_OP');
  // Pick QA_Item_IMEI_OP (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_OP"]', { insideModal: true, note: 'Pick QA_Item_IMEI_OP (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // QAOP{ctx.op+1}-2 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-2"]]');
  // QAOP{ctx.op+1}-1 is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]');
  await app.screenshot('TC_MCAU_084');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
