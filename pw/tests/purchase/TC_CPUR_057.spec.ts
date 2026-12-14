// TC_CPUR_057: The same additional ledger twice in one purchase bill stops the save
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, negative, charges, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: purchase bill -> Additional Details -> freight 100 -> freight again 50 -> Save
//   - Open question: re-checked KB - 08-tax-expenses 2.3 confirms duplicate additional ledgers are rejected at save with AlertMsg.DublicateAddLedger (transactionin.component.ts:10442-10457); text not found in a second code query.
//   - KB: codekb md sales-purchase/17 part-4 (save stops for duplicate additional ledgers)
// Expected:
//   - Save is stopped because of the duplicate additional ledger
// Destructive: yes
// spec-hash: 7c5c8cb0968dbf79
import { test, expect } from '../../lib/fixtures';

test('The same additional ledger twice in one purchase bill stops the save → in QA GST Billing General → save → open Purchase List → Save is stopped because of the duplicate additional ledger', { tag: ['@TC_CPUR_057', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_057', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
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
  // Additional Details: empty line
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[1]');
  await app.sleep(1);
  // Spacebar: expense ledgers
  await app.press('Space', { target: '#txt-ledgerLinkID-2' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-amount-2' });
  // Freight 100
  await app.fill('#txt-amount-2', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Next empty additional line
  await app.click('xpath=(//div[@row-index="3"]//div[@col-id="ledgerLinkID"])[1]');
  await app.sleep(1);
  await app.press('Space', { target: '#txt-ledgerLinkID-3' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Same Freight ledger again
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.screenshot('TC_CPUR_057_second_row');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Alert for the duplicate additional ledger
  await app.assertVisible('xpath=//ngb-modal-window[contains(translate(.,"LEDGR","ledgr"),"ledger")]');
  await app.screenshot('TC_CPUR_057_alert');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Bill still open, not saved
  await app.assertValue('input[id^="txtentryNo"]', '{ctx.inv}');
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
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // No bill with this Invoice No.
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]');
  await app.screenshot('TC_CPUR_057');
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
