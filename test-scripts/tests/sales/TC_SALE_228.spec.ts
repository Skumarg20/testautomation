// TC_SALE_228: After selecting item the focus navigate to batch column(if enable) else on expiry(if enable) else on quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-015 (Sale checklist row 15)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Precondition: batch is enabled (chemist), Barcode Required = Batch wise; QA_Item_GST12 has batches QAB1.. (QAB1 first, FIFO)
// Expected:
//   - After selecting the item the cursor goes to the batch window (batch enabled)
//   - After the batch is selected, batch and expiry fill from the batch and the cursor waits on the quantity cell
// Destructive: yes
// spec-hash: 8cffdba5b9954cea
import { test, expect } from '../../lib/fixtures';

test('After selecting item the focus navigate to batch column(if enable) else on expi… → in QA Chemist → open Sale Bill → After selecting the item the cursor goes to the batch window (batch e…', { tag: ['@TC_SALE_228', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_228', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(4);
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell of line 1 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 1 opens Select Item' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter selects QA_Item_GST12
  await app.press('Enter');
  // Batch is enabled (chemist): the cursor moves to the batch window, not to quantity
  await app.waitText('Closing Qty.', { note: 'Batch is enabled (chemist): the cursor moves to the batch window, not to quantity' });
  // Batch window lists the item's batches (QAB1 first, FIFO)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]', { note: 'Batch window lists the item\'s batches (QAB1 first, FIFO)' });
  await app.sleep(2);
  await app.screenshot('TC_SALE_228_batchwin');
  // Enter selects the highlighted batch QAB1
  await app.press('Enter', { note: 'Enter selects the highlighted batch QAB1' });
  await app.sleep(2);
  // Batch window closes after the selection
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'Batch window closes after the selection' });
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Line 1 expiryDate shows 12-2028
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate" and contains(.,"12-2028")])[1]');
  // Expiry comes from the batch; the cursor skips it and waits on the quantity cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus', { note: 'Expiry comes from the batch; the cursor skips it and waits on the quantity cell' });
  await app.screenshot('TC_SALE_228');
  // Escape leaves the current cell
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // App asks: exit without saving?
  await app.waitText('without saving');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(3);
});
