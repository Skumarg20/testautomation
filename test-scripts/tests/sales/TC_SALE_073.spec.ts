// TC_SALE_073: Auto batch selection impact
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-034 (Stock row 34)
//   - Group: Stock effect
//   - Manual steps: Use auto batch suggestion during sale
//   - Needs: chemist account
//   - Batch Window Index on (#1, Control Room) = FIFO Date
// Expected:
//   - System picks batch with earliest expiry / FIFO stock
// Destructive: yes
// spec-hash: a08eca5cfcc9a758
import { test, expect } from '../../lib/fixtures';

test('Auto batch selection impact → in QA Chemist → set Batch Window Index on #1 = FIFO Date → open Sale Bill → pick QA_Item_GST12 → System picks batch with earliest expiry / FIFO stock', { tag: ['@TC_SALE_073', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_073', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist');
  // Default for chemist: batch window ordered by FIFO (purchase) date
  await app.ensureSetting('Batch Window Index on #1 = FIFO Date', { note: 'Default for chemist: batch window ordered by FIFO (purchase) date' });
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
  // Search QA_Item_GST12 (the list can open empty right after a save)
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  // Item found
  await app.waitText('QA_Item_GST12');
  // Enter picks the found QA_Item_GST12
  await app.press('Enter');
  // The batch window opens with each batch and its closing quantity
  await app.waitText('Closing Qty.', { note: 'The batch window opens with each batch and its closing quantity' });
  await app.sleep(2);
  // First-in batch QAB1 (purchased first in QA-P1, before QANE1/QAB2/QAB3) is on top and highlighted
  await app.assertVisible('xpath=//div[@role="row" and @row-index="0" and contains(@class,"ag-row-selected")]//div[@col-id="batchName" and normalize-space()="QAB1"]', { note: 'First-in batch QAB1 (purchased first in QA-P1, before QANE1/QAB2/QAB3) is on top and highlighted' });
  // Accept the suggested batch
  await app.press('Enter', { note: 'Accept the suggested batch' });
  await app.sleep(2);
  // Suggested batch QAB1 goes on the line
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]', { note: 'Suggested batch QAB1 goes on the line' });
  await app.screenshot('TC_SALE_073_fifo');
  // Go to the dashboard
  await app.press('Alt+H');
  // App asks before dropping the unsaved bill
  await app.waitText('Transaction data will be loss');
  // Yes: leave without saving
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
