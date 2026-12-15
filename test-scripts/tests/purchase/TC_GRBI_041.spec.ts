// TC_GRBI_041: Same item bought at a new M.R.P keeps a separate M.R.P stock line
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, mrp, stock, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: item stock 10 at M.R.P 95.00
//   - Manual steps: Purchase > Bill -> same item, Qty 20, M.R.P 100.00 -> save -> open Stock / sale bill MRP popup
//   - KB: components-b-selection-and-filters.md 3.5 (grocery batch = MRP); Helper.services.ts:6080,7548 (CFG-35 'mrp wise'); locking-format-merge-gst.md 5.3 (bustype 17 batchname = MRP text)
//   - Open question: if the same M.R.P is entered again, is the stock merged into the existing M.R.P line? Re-check 2026-11-17: vimeo:1230153274#23 (training) says grocery items run M.R.P-wise and the M.R.P is entered at stock-in; jira:MBC-4808 (Done) is a data fix between item and M.R.P stock; merge for the same M.R.P is not stated.
// Expected:
//   - Two M.R.P lines exist: 95.00 with 10 and 100.00 with 20
// Destructive: yes
// spec-hash: b7b7c32f336cc36e
import { test, expect } from '../../lib/fixtures';

test('Same item bought at a new M.R.P keeps a separate M.R.P stock line → in QA GST Grocery → pick QA_Supplier_Reg → pick QA_Item_GST12 → save → Two M.R.P lines exist: 95.00 with 10 and 100.00 with 20', { tag: ['@TC_GRBI_041', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_041', createsData: true });
  await app.useCompany('QA GST Grocery');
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
  // M.R.P cell
  await app.press('Control+a', { target: '#txt-batchLinkID-0', optional: true });
  // M.R.P 100.00
  await app.fill('#txt-batchLinkID-0', '100', { optional: true, insideModal: true });
  await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 20
  await app.fill('#txt-quantity-0', '20', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 80
  await app.fill('#txt-salePurchaseRate-0', '80', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.waitText('M.R.P Details', { optional: true, timeoutMs: 8000 });
  // Accept M.R.P Details
  await app.press('F10', { ifText: 'M.R.P Details' });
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
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // M.R.P lot window
  await app.waitText('Closing Qty');
  // New M.R.P 100.00 line
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"100.00")]');
  // Old M.R.P 95.00 line kept
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"95.00")]');
  await app.screenshot('TC_GRBI_041');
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
