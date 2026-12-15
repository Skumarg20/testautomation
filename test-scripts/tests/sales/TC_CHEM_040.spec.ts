// TC_CHEM_040: Skip batch window = Yes still opens the window when the item has 2 or more stocked batches
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, settings, boundary, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Skip batch window (if batch < 2) = Yes
//   - Data: QA_BATCH_ITEM with 2 stocked batches
//   - KB: registry:setting:4308; INT-09
// Expected:
//   - The batch window opens and the user must pick a batch
// Destructive: yes
// spec-hash: d10d80f10d8b5f64
import { test, expect } from '../../lib/fixtures';

test('Skip batch window = Yes still opens the window when the item has 2 or more stoc… → in QA Pharma Distribution → The batch window opens and the user must pick a batch', { tag: ['@TC_CHEM_040', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_040', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Skip batch window = Yes'] });
  // Precondition: Skip batch window = Yes
  await app.ensureSetting('Skip batch window = Yes', { optionalEnv: true, note: 'Precondition: Skip batch window = Yes' });
  await app.press('Alt+H');
  await app.sleep(3);
  await app.setSetting('Skip batch window (if batch < 2) = Yes');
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
  // Batch window still opens (2+ stocked batches)
  await app.waitText('Closing Qty.', { note: 'Batch window still opens (2+ stocked batches)' });
  await app.sleep(1.5);
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Closing Qty.")]');
  // No batch filled before picking
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(normalize-space(),"QA_B")]', { note: 'No batch filled before picking' });
  // Batch QA_B_OK
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="batchName"]', { insideModal: true, note: 'Batch QA_B_OK' });
  // Take QA_B_OK
  await app.press('Enter');
  await app.sleep(2);
  // QA_B_OK on the line after picking
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(normalize-space(),"QA_B_OK")]');
  await app.screenshot('TC_CHEM_040');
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
    await app.setSetting('Skip batch window (if batch < 2) = No');
  });
});
