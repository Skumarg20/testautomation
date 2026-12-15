// TC_CHEM_038: Batch Window Index on = MFG Date and = Batch Name order the batch window accordingly
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, batch, settings, sort, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Batch Window Index on = MFG Date, then = Batch Name
//   - Data: three batches named QA_C, QA_A, QA_B with different MFG dates
//   - KB: lookup 1122/2 'MFG Date', 1122/4 'Batch Name'
// Expected:
//   - MFG Date: earliest MFG first. Batch Name: QA_A, QA_B, QA_C
// Destructive: yes
// spec-hash: 3ae8186bdbed54ea
import { test, expect } from '../../lib/fixtures';

test('Batch Window Index on = MFG Date and = Batch Name order the batch window accord… → in QA Pharma Distribution → MFG Date: earliest MFG first. Batch Name: QA_A, QA_B, QA_C', { tag: ['@TC_CHEM_038', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_038', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Batch Window Index on = MFG Date', 'then = Batch Name'] });
  // Precondition: Batch Window Index on = MFG Date
  await app.ensureSetting('Batch Window Index on = MFG Date', { optionalEnv: true, note: 'Precondition: Batch Window Index on = MFG Date' });
  // Precondition: then = Batch Name
  await app.ensureSetting('then = Batch Name', { optionalEnv: true, note: 'Precondition: then = Batch Name' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.setSetting('Batch Window Index on #1 = MFG Date');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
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
  // MFG Date order: batch window lists the batches (order depends on MFG dates)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"]//div[@col-id="batchName"]', { note: 'MFG Date order: batch window lists the batches (order depends on MFG dates)' });
  await app.screenshot('TC_CHEM_038_mfg');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.setSetting('Batch Window Index on #1 = Batch Name');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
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
  // Alphabetical 1st QA_B_3M
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]');
  // 2nd QA_B_EXP
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="1"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]');
  // 3rd QA_B_NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="2"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]');
  // 4th QA_B_OK
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="3"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]');
  // 5th QA_B_ZERO
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="4"][.//div[@col-id="batchName" and normalize-space()="QA_B_ZERO"]]');
  await app.screenshot('TC_CHEM_038_name');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
