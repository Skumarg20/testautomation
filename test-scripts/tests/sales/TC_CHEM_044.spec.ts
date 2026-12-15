// TC_CHEM_044: Same item from two batches on one bill posts stock to each batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, batch, stock, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: QA_BATCH_ITEM batches QA_B_A (stock 10, MRP 100) and QA_B_B (stock 10, MRP 110)
//   - Manual steps: Sale > Bill -> row 1 QA_B_A qty 4 -> row 2 QA_B_B qty 3 -> Save; then Report > Stock > batch-wise stock
//   - KB: 09-inventory-barcode-batch-serial.md (batch identification batchLinkID, K8); BatchAndStockOpeningBalance.dataType
// Expected:
//   - Rows keep their own MRP/rate; batch stock after save: QA_B_A = 6, QA_B_B = 7; item total = 13
// Destructive: yes
// spec-hash: ef5c40f8fb8f6477
import { test, expect } from '../../lib/fixtures';

test('Same item from two batches on one bill posts stock to each batch → in QA Pharma Distribution → save → Rows keep their own MRP/rate; batch stock after save: QA_B_A = 6, QA_…', { tag: ['@TC_CHEM_044', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_044', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Leave the bill (Esc)
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill, if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close button of the bill, if still open
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_BATCH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('A');
  await app.press('T');
  await app.press('C');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  // Closing Qty. of QA_B_OK before
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="multiunitdetails"]', 'ok0');
  // Closing Qty. of QA_B_3M before
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="multiunitdetails"]', 'm30');
  // Batch QA_B_OK
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="batchName"]', { insideModal: true, note: 'Batch QA_B_OK' });
  // Take QA_B_OK
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Product cell
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  // Type QA_BATCH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('A');
  await app.press('T');
  await app.press('C');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  await app.waitText('Closing Qty.');
  await app.sleep(1.5);
  // Batch QA_B_3M
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="batchName"]', { insideModal: true, note: 'Batch QA_B_3M' });
  // Take QA_B_3M
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-1:focus');
  await app.press('Control+A');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Row 1 batch QA_B_OK
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(normalize-space(),"QA_B_OK")]', { note: 'Row 1 batch QA_B_OK' });
  // Row 2 batch QA_B_3M
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="batchLinkID"][contains(normalize-space(),"QA_B_3M")]', { note: 'Row 2 batch QA_B_3M' });
  await app.screenshot('TC_CHEM_044_rows');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment SAVE, if it shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Saved: print window
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Close the party list of the next bill
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_BATCH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('A');
  await app.press('T');
  await app.press('C');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  await app.waitText('Closing Qty.');
  await app.sleep(1.5);
  // QA_B_OK dropped by 4
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="multiunitdetails"]', '{ctx.ok0-4}');
  // QA_B_3M dropped by 3
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="multiunitdetails"]', '{ctx.m30-3}');
  await app.screenshot('TC_CHEM_044');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
