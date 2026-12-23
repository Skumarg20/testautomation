// TC_CHEM_037: Batch Window Index on = FIFO Date (default 3): oldest purchased batch first
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, settings, sort, fifo, passed
// Preconditions:
//   - Settings: Batch Window Index on = FIFO Date (crawl: both trade companies show 'FIFO Date'; base default T^^^^^^3)
//   - Data: same three batches as TC_CHEM_036
//   - KB: registry:setting:145; Profiler.cs:715-734 (types 3, 5, 13 default 3)
//   - Data: QA_BATCH_ITEM batches (restock purchase QA-RS2 from QA_Supplier, 19-11-2026): QA_B_NE exp 12-2026, QA_B_3M 02-2027, QA_B_OK 12-2028, QA_B_EXP 10-2026 (a purchase refuses an expired date, so it was bought as 12-2028 and edited to 10-2026 in Item > F4 > Batch List > F3), QA_B_ZERO 1 pc 12-2028
// Expected:
//   - Batches listed in purchase (FIFO) date order: 06/2028 batch first
// spec-hash: 336e2406a03d911d
import { test, expect } from '../../lib/fixtures';

test('Batch Window Index on = FIFO Date (default 3): oldest purchased batch first → in QA Pharma Distribution → Batches listed in purchase (FIFO) date order: 06/2028 batch first', { tag: ['@TC_CHEM_037', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_037', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Batch Window Index on = FIFO Date'] });
  // Precondition: Batch Window Index on = FIFO Date
  await app.ensureSetting('Batch Window Index on = FIFO Date', { optionalEnv: true, note: 'Precondition: Batch Window Index on = FIFO Date' });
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
  // Batch Window Index on = FIFO Date (company value)
  await app.assertSetting('Batch Window Index on #1 = FIFO Date', { note: 'Batch Window Index on = FIFO Date (company value)' });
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
  // 1st: QA_B_NE (purchase line 1)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="0"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]');
  // 2nd: QA_B_3M (line 2)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="1"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]');
  // 3rd: QA_B_OK (line 3)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="2"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]');
  // 4th: QA_B_EXP (line 4) although it has the earliest expiry 10-2026: not expiry order
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="3"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]');
  // 5th: QA_B_ZERO (line 5)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][@row-index="4"][.//div[@col-id="batchName" and normalize-space()="QA_B_ZERO"]]');
  await app.screenshot('TC_CHEM_037');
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
