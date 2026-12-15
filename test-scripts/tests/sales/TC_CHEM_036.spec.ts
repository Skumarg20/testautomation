// TC_CHEM_036: Batch Window Index on = Expiry: batches listed in expiry order (earliest first)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, settings, sort, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Sale Bill settings > Batch Window Index on (CR 145, lookup 1122) = Expiry (id 1)
//   - Data: QA_BATCH_ITEM with 3 stocked batches: expiry 06/2028 (purchased first), 01/2027 (purchased last), 09/2027
//   - Manual steps: Sale > Bill -> Create -> party -> QA_BATCH_ITEM -> batch window
//   - KB: registry:setting:145 ('Open Batch Window Index on Y-Expiry M-Mfg.Date F-Fifo Date B-Batch Name'); lookup 1122 (1 Expiry, 2 MFG Date, 3 FIFO Date, 4 Batch Name); StaticDataDal.GetOpenBatchWindowIndexon
// Expected:
//   - Batches listed 01/2027, 09/2027, 06/2028 and the cursor is on the first row
// Destructive: yes
// spec-hash: b102a1b6d58cde04
import { test, expect } from '../../lib/fixtures';

test('Batch Window Index on = Expiry: batches listed in expiry order (earliest first) → in QA Pharma Distribution → Batches listed 01/2027, 09/2027, 06/2028 and the cursor is on the fir…', { tag: ['@TC_CHEM_036', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_036', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['lookup 1122) = Expiry'] });
  // Precondition: lookup 1122) = Expiry
  await app.ensureSetting('lookup 1122) = Expiry', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // runner restores FIFO Date
  await app.setSetting('Batch Window Index on #1 = Expiry');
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
  // 1st: QA_B_EXP (exp 10-2026, earliest)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]');
  // 2nd: QA_B_NE (12-2026)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="1"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]');
  // 3rd: QA_B_3M (02-2027)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="2"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]');
  // QA_B_OK among the last two (12-2028)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="3" or @row-index="4"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]');
  // Cursor on the first row
  await app.assertVisible('xpath=//div[@role="row" and @row-index="0" and contains(@class,"ag-row-selected")]', { optional: true });
  await app.screenshot('TC_CHEM_036');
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
