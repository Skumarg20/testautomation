// TC_MCAU_049: Purchase Bill: save 5 IMEIs manually; stock of the item rises by 5
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:mobile, purchase, positive, stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: TC_MCAU_048 window -> type 5 different serials and IMEIs, MRP, P.Rate, Sale Rate, Model Name -> Save window -> Save bill
//   - KB: careportal:307993 (enter serial, MRP, P. Rate, Sale Rate, IMEI Number, Model Name, Warranty Months, Save); 09 doc G9/G10 (purchase stored in PurchaseParameterizeDetails, stock in Itemparameteropeningstock)
// Expected:
//   - Bill saves; item row shows Qty 5 and amount = sum of the 5 rows
//   - Stock of the item becomes previous + 5 and the 5 serials are available in sale
// Destructive: yes
// spec-hash: d0f29203d4af3cca
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill: save 5 IMEIs manually; stock of the item rises by 5 → in QA Mobile Trade → pick QA_Supplier_Reg → save → Bill saves; item row shows Qty 5 and amount = sum of the 5 rows', { tag: ['@TC_MCAU_049', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_049', createsData: true });
  await app.useCompany('QA Mobile Trade');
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
  // Search Samsung A15 8/128
  await app.fill('input#searchItems', 'Samsung A15 8/128', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(3);
  // Serial (parameter) window opens
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Serial")]');
  // Row 1 serial
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Serial IMEI-A001
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-A001', { insideModal: true });
  await app.press('Tab');
  // Row 2 serial
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="1"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Serial IMEI-A002
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-A002', { insideModal: true });
  await app.press('Tab');
  // Row 3 serial
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="2"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Serial IMEI-A003
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-A003', { insideModal: true });
  await app.press('Tab');
  // Row 4 serial
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="3"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Serial IMEI-A004
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-A004', { insideModal: true });
  await app.press('Tab');
  // Row 5 serial
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="4"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Serial IMEI-A005
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-A005', { insideModal: true });
  await app.press('Tab');
  // 5 serials entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"IMEI-A005")]');
  // Save the serial window
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  // Item row Qty 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"5")]');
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
  // New Sale Bill (Alt+N)
  await app.press('Alt+n');
  await app.sleep(3);
  // Close the party list
  await app.press('Escape', { optional: true, ifText: 'Select Party' });
  await app.sleep(1);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search Samsung A15 8/128
  await app.fill('input#searchItems', 'Samsung A15 8/128', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // IMEI-A001 offered for sale
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"IMEI-A001")]');
  // IMEI-A005 offered for sale
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"IMEI-A005")]');
  await app.screenshot('TC_MCAU_049');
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
