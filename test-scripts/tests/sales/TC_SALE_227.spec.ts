// TC_SALE_227: Save sale with invalid batch name
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-033 (Stock row 33)
//   - Group: Batch and expiry
//   - Manual steps: Mistype batch manually
//   - Needs: chemist account
//   - Precondition: batch-wise item QA_Item_GST12; Stock Negative allowed = Yes (QA Chemist)
// Expected:
//   - A mistyped (non-existing) batch name is validated: the batch window shows '<name> Not Found!' and no new batch is created or put on the line
// Destructive: yes
// spec-hash: 9e6e97e82255c73d
import { test, expect } from '../../lib/fixtures';

test('Save sale with invalid batch name → in QA Chemist → pick QA_Item_GST12 → A mistyped (non-existing) batch name is validated: the batch window s…', { tag: ['@TC_SALE_227', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_227', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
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
  await app.sleep(2);
  // Enter selects QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(2);
  // Type QAZZ9 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAZZ9', { insideModal: true, note: 'Type QAZZ9 in the batch window search' });
  await app.sleep(2);
  // Typing a batch name that does not exist: the batch window says 'QAZZ9 Not Found!'
  await app.waitText('QAZZ9 Not Found!', { note: 'Typing a batch name that does not exist: the batch window says \'QAZZ9 Not Found!\'' });
  // Only the existing batches stay listed; nothing is created
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]');
  await app.screenshot('TC_SALE_227');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // No batch QAZZ9 on the line
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAZZ9")]', { note: 'No batch QAZZ9 on the line' });
  // Escape clears the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Escape again closes the bill
  await app.press('Escape');
  await app.sleep(2);
  // App asks: exit without saving?
  await app.waitText('without saving', { optional: true });
  // Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // The bill is closed
  await app.assertNotVisible('xpath=//button[starts-with(@id,"btnEsc")]');
});
