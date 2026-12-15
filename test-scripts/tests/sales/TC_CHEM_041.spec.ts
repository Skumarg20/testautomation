// TC_CHEM_041: Show only available stock in Batch Window = Yes hides zero-stock batches
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Show only available stock in Batch Windows - Sale (CR 146, key showOnlyAvailStockBatchWindow) = Yes (default), then No
//   - Data: QA_BATCH_ITEM with batch QA_B_ZERO fully sold (stock 0) and QA_B_OK in stock
//   - KB: registry:setting:146 (base T^^^^^^T)
// Expected:
//   - Yes: only QA_B_OK is listed. No: QA_B_ZERO is also listed with stock 0
// Destructive: yes
// spec-hash: dd8dedf5ca5e75c9
import { test, expect } from '../../lib/fixtures';

test('Show only available stock in Batch Window = Yes hides zero-stock batches → in QA Pharma Distribution → Yes: only QA_B_OK is listed. No: QA_B_ZERO is also listed with stock 0', { tag: ['@TC_CHEM_041', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_041', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['key showOnlyAvailStockBatchWindow) = Yes'] });
  // Precondition: key showOnlyAvailStockBatchWindow) = Yes
  await app.ensureSetting('key showOnlyAvailStockBatchWindow) = Yes', { optionalEnv: true });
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
  await app.setSetting('Show only available stock in Batch Windows - Sale = Yes');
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
  // Yes: QA_B_ZERO (stock 0) not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QA_B_ZERO"]', { note: 'Yes: QA_B_ZERO (stock 0) not listed' });
  await app.screenshot('TC_CHEM_041_yes');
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
  await app.setSetting('Show only available stock in Batch Windows - Sale = No');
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
  // No: QA_B_ZERO listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QA_B_ZERO"]');
  // with Closing Qty. 0
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_ZERO"]]//div[@col-id="multiunitdetails"][normalize-space()="0" or normalize-space()="0.00"]');
  await app.screenshot('TC_CHEM_041_no');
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
    await app.setSetting('Show only available stock in Batch Windows - Sale = Yes');
  });
});
