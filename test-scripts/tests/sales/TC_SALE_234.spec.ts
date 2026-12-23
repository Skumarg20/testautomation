// TC_SALE_234: Verify Barcode Scanning While billing Master wise & Batch wise Barcode with parameter trade
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-037 (Sale checklist row 37)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Setting: Barcode Required = Batch wise (QA Chemist); QA_Item_GST12 item barcode 11110001, batch QAB3 barcode 21110003
// Expected:
//   - Scanning the item (master) barcode finds the item and opens the batch window to choose the batch
//   - Scanning a batch barcode fills the item and that batch directly (no batch window) and the cursor waits on quantity
// Destructive: yes
// spec-hash: 47c890b53e8dd964
import { test, expect } from '../../lib/fixtures';

test('Verify Barcode Scanning While billing Master wise & Batch wise Barcode with par… → in QA Chemist → Scanning the item (master) barcode finds the item and opens the batch…', { tag: ['@TC_SALE_234', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_234', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Batch wise'] });
  // Precondition: Barcode Required = Batch wise
  await app.ensureSetting('Barcode Required = Batch wise', { optionalEnv: true, note: 'Precondition: Barcode Required = Batch wise' });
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
  // Scan the item (master) barcode 11110001 of QA_Item_GST12
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  // Master barcode: the item is found and the batch window opens to choose the batch
  await app.waitText('Closing Qty.', { note: 'Master barcode: the item is found and the batch window opens to choose the batch' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB3"]]');
  await app.sleep(2);
  // Pick the first batch QAB1
  await app.press('Enter', { note: 'Pick the first batch QAB1' });
  await app.sleep(2);
  // Line 1 itemLinkID shows QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Line 1 batchLinkID shows QAB1
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  // Leave the rate cell: next line
  await app.press('Enter');
  await app.sleep(2);
  // Barcode cell of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="tmp_barcode"])[1]');
  await app.sleep(1);
  // Scan the batch barcode 21110003 (batch QAB3, Barcode Required = Batch wise)
  await app.fill('#txt-tmp_barcode-1', '21110003', { note: 'Scan the batch barcode 21110003 (batch QAB3, Barcode Required = Batch wise)' });
  await app.press('Enter');
  await app.sleep(3);
  // Batch barcode: no batch window, the batch is known from the barcode
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id="multiunitdetails" and normalize-space()="Closing Qty."]', { note: 'Batch barcode: no batch window, the batch is known from the barcode' });
  // Line 2 itemLinkID shows QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Line 2 batchLinkID shows QAB3
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]');
  // Line 2 expiryDate shows 12-2028
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="expiryDate" and contains(.,"12-2028")])[1]');
  // Cursor waits on the quantity of line 2
  await app.assertVisible('#txt-unitToEnteredValue-1:focus');
  await app.screenshot('TC_SALE_234');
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
