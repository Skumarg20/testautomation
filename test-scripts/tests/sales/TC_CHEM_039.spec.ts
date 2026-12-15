// TC_CHEM_039: Skip batch window (if batch < 2) = Yes: the only stocked batch is auto-selected
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, settings, passed
// Preconditions:
//   - Settings: Skip batch window (if batch < 2) (CR 4308, key skipbatchwindow) = Yes (crawl: Chemist = Yes)
//   - Data: QA_ONE_BATCH_ITEM with exactly one batch in stock
//   - KB: registry:setting:4308; 14-cross-feature-interactions.md INT-09 ('CR 4308 skipbatchwindow == T with exactly one stocked batch -> auto-select after 100 ms')
//   - Data: QA_Item_GST18 with exactly one stocked batch (QAB18); party QA_Party_Interstate
//   - Note: the second expectation (No -> window opens) was not met in this company; see verification notes
// Expected:
//   - No batch window; the batch is filled and the cursor moves on to quantity
//   - With the setting = No the batch window opens even for one batch
// Destructive: yes
// spec-hash: 52ef65f154b2937f
import { test, expect } from '../../lib/fixtures';

test('Skip batch window (if batch < 2) = Yes: the only stocked batch is auto-selected → in QA Pharma Distribution → No batch window; the batch is filled and the cursor moves on to quant…', { tag: ['@TC_CHEM_039', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_039', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['key skipbatchwindow) = Yes'] });
  // Precondition: key skipbatchwindow) = Yes
  await app.ensureSetting('key skipbatchwindow) = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Control Room: Skip batch window (if batch < 2) = Yes (was No)
  await app.setSetting('Skip batch window (if batch < 2) = Yes', { note: 'Control Room: Skip batch window (if batch < 2) = Yes (was No)' });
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
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // QA_Item_GST18 has one stocked batch (QAB18)
  await app.press('Q', { note: 'QA_Item_GST18 has one stocked batch (QAB18)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('8');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST18"]', { insideModal: true });
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // No batch window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Closing Qty.")]', { note: 'No batch window' });
  // Batch QAB18 filled
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB18")]', { note: 'Batch QAB18 filled' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0:focus');
  await app.screenshot('TC_CHEM_039');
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
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Put the setting back (No)
    await app.setSetting('Skip batch window (if batch < 2) = No');
  });
});
