// TC_MCAU_090: Sale Return cannot return an IMEI that was not sold
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:mobile, trade:computer, sales, return, negative, passed
// Preconditions:
//   - Manual steps: Sale > Return -> serial item -> try an IMEI still in stock / never sold
//   - Open question: validation not described in the KB. Re-check 2026-11-17: careportal:300889 / 296721 cover generic sale return only; no serial validation source
//   - KB: 09 doc K9 (serial uniqueness checked only on purchase; none found on sale side)
//   - Data: QA_Item_IMEI_OP; the steps add their own opening serials and sale each run
// Expected:
//   - An IMEI that was not sold is not offered: Sale Return is bill-based (Single) and Loading Bills lists only the sold serials of that bill
// Destructive: yes
// spec-hash: 9852c3db5f672c58
import { test, expect } from '../../lib/fixtures';

test('Sale Return cannot return an IMEI that was not sold → in QA Mobile Trade → go to /dashboard → open Opening Stock → save → An IMEI that was not sold is not offered: Sale Return is bill-based (…', { tag: ['@TC_MCAU_090', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_090', verifiedOn: '2026-11-19', createsData: true });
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
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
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
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Sale > Return > Create
  await app.openScreen('sale_return');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // Sale return offers only 'Single' (return against a bill)
  await app.assertOptions('#returnOfBill', 'Single');
  // Bill No. = this run's sale
  await app.fill('#txtbillNo', '{ctx.b}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2.5);
  // Bill amount 10000.00
  await app.assertValue('#txttotaliteminvoice', '10000.00');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // The sold IMEI is offered
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QAOP{ctx.op+1}-1"]');
  // The IMEI never sold (still in stock) is not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QAOP{ctx.op+1}-2"]', { note: 'The IMEI never sold (still in stock) is not offered' });
  await app.screenshot('TC_MCAU_090');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Cursor on line 2
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Try to add another item/IMEI on line 2
  await app.press('Enter');
  await app.sleep(2.5);
  // No item window: nothing outside the bill can be returned
  await app.assertNotVisible('xpath=//*[contains(text(),"Total no of items")]');
  // No serial window
  await app.assertNotVisible('xpath=//*[contains(text(),"Avl. Serial No")]');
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
