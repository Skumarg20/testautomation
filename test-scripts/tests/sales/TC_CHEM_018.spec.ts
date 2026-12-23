// TC_CHEM_018: Expired batch is shown red with EXP in the batch picker
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, batch, ui, passed
// Preconditions:
//   - Data: item QA_BATCH_ITEM with batches QA_B_EXP (expiry last month), QA_B_NE (expiry in 30 days), QA_B_OK (expiry in 2 years), all with stock
//   - Manual steps: Sale > Bill -> Create -> party -> type QA_BATCH_ITEM -> batch window opens
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 (picker cell colours: expired red 'EXP', near-expiry 'NE', processinbatch.component.ts:173-181)
//   - Data: QA_BATCH_ITEM batches (restock purchase QA-RS2 from QA_Supplier, 19-11-2026): QA_B_NE exp 12-2026, QA_B_3M 02-2027, QA_B_OK 12-2028, QA_B_EXP 10-2026 (a purchase refuses an expired date, so it was bought as 12-2028 and edited to 10-2026 in Item > F4 > Batch List > F3), QA_B_ZERO 1 pc 12-2028
// Expected:
//   - QA_B_EXP is marked 'EXP' in red, QA_B_NE is marked 'NE', QA_B_OK has no mark
// spec-hash: 384ed24f9401fb84
import { test, expect } from '../../lib/fixtures';

test('Expired batch is shown red with EXP in the batch picker → in QA Pharma Distribution → QA_B_EXP is marked \'EXP\' in red, QA_B_NE is marked \'NE\', QA_B_OK has…', { tag: ['@TC_CHEM_018', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_018', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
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
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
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
  // QA_B_EXP (10-2026, expired): status EXP in red
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="deal" and normalize-space()="EXP" and contains(@style,"color: red")]');
  // QA_B_EXP batch name in red
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="batchName" and contains(@style,"color: red")]', { note: 'QA_B_EXP batch name in red' });
  // QA_B_NE (12-2026, within 90 days): status NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]//div[@col-id="deal" and normalize-space()="NE"]');
  // QA_B_OK (12-2028): no mark
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="deal" and normalize-space()=""]');
  await app.screenshot('TC_CHEM_018');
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
