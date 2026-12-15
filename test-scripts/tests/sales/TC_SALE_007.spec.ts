// TC_SALE_007: Expired (EXP) batch shows the "Expired" warning
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-07
//   - Status: Ported, asserts the warning
//   - Data: expired batch QAEXP1 of QA_Item_GST12 (5 in stock) - bought on purchase QA-EXR1 with expiry 12-2028 (a purchase refuses a past expiry), then expiry edited to 10-2026 with the pencil in the sale batch window (Batch Details > Expiry > Update)
//   - Setting (Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure): Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate is the QA Chemist value; the recorded run happened to have Ask set, and Ask/Ban/Indicate all block expired batches the same way (see TC_SALE_221)
// Expected:
//   - The expired batch is shown as EXP (red) in the batch window
//   - Selecting it shows the warning '<batch> Expired!' and the batch is not taken (window stays open, line has no batch)
// Destructive: yes
// spec-hash: 5e521960b624245d
import { test, expect } from '../../lib/fixtures';

test('Expired (EXP) batch shows the "Expired" warning → in QA Chemist → pick QA_Item_GST12 → The expired batch is shown as EXP (red) in the batch window', { tag: ['@TC_SALE_007', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_007', verifiedOn: '2026-11-19', createsData: false });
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
  // Batch QAEXP1 (expiry 10-2026) is marked EXP in red
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAEXP1"]][contains(.,"10-2026")][contains(.,"EXP")]', { note: 'Batch QAEXP1 (expiry 10-2026) is marked EXP in red' });
  // Type QAEXP1 in the batch window search
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAEXP1', { insideModal: true, note: 'Type QAEXP1 in the batch window search' });
  await app.sleep(2);
  // Try to select the expired batch QAEXP1
  await app.press('Enter', { note: 'Try to select the expired batch QAEXP1' });
  // Warning: QAEXP1 Expired!
  await app.waitText('QAEXP1 Expired!');
  await app.sleep(2);
  // The batch window stays open: the expired batch is not taken
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'The batch window stays open: the expired batch is not taken' });
  await app.screenshot('TC_SALE_007');
  // Close the batch window
  await app.press('Escape', { note: 'Close the batch window' });
  await app.sleep(2);
  // The bill line has no QAEXP1 batch
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAEXP1")]', { note: 'The bill line has no QAEXP1 batch' });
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
