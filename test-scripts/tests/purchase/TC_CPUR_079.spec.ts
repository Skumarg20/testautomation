// TC_CPUR_079: Cancel a purchase bill asks for a reason and keeps it in the list as cancelled
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, cancel, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: user with cancel right (IsCancel)
//   - Manual steps: Purchase > Bill list -> Cancel the bill -> enter reason
//   - Open question: re-checked KB - careportal:308174 confirms cancel from the Purchase Bill List with a mandatory 'Enter valid reason' field; how a cancelled purchase shows in the list and its stock effect are not documented.
//   - KB: codekb md sales-purchase/17 part-11 (Cancel needs IsCancel, asks for a reason, posts ActionType Cancel with cancelRemarks); careportal:308174#0 (Purchase Bill List cancel with 'Enter valid reason')
// Expected:
//   - A reason is required; the bill is marked cancelled
// Destructive: yes
// spec-hash: 1c18fa3c6f6e1be2
import { test, expect } from '../../lib/fixtures';

test('Cancel a purchase bill asks for a reason and keeps it in the list as cancelled → in QA Billing General → save → open Purchase List → A reason is required; the bill is marked cancelled', { tag: ['@TC_CPUR_079', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_079', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no. (new each run)
  await app.fill('input[id^="txtentryNo"]', 'QA{now}');
  // Remember this run's invoice no.
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Bill Adjustment popup (not always)
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (only when it came)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Bill Details window (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Save again (not needed once a new bill opened)
  await app.press('F10', { unlessText: 'Select Party' });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Focus the test bill
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // Open 'Selected Purchase Bill'
  await app.press('Enter');
  await app.sleep(3);
  // Cancel tab
  await app.clickText('Cancel');
  await app.sleep(2);
  await app.waitText('Enter valid reason');
  // Save with empty reason
  await app.clickText('Save', { insideModal: true });
  await app.sleep(2);
  // Empty reason not accepted: Cancel Bill window stays
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Cancel")]');
  // Reason
  await app.fill('xpath=(//ngb-modal-window//textarea | //ngb-modal-window//input[contains(@placeholder,"reason")])[1]', 'QA test cancel', { insideModal: true });
  await app.clickText('Save', { insideModal: true });
  await app.sleep(2);
  await app.waitText('Confirmation');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Bill listed as cancelled
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]])[1][contains(.,"Cancel")]');
  await app.screenshot('TC_CPUR_079');
  await app.cleanup(async () => {
    // Esc: close any open window
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
