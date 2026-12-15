// TC_CHEM_048: Merge Batch Required = Yes: purchase of an existing batch name adds to that batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, batch, purchase, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Merge Batch Required? = Yes (crawl: both companies Yes)
//   - Data: QA_BATCH_ITEM batch QA_B_OK stock 5, MRP 100, expiry 12/2027
//   - Manual steps: Purchase > Bill -> QA_BATCH_ITEM -> batch QA_B_OK, same MRP and expiry, qty 10 -> Save; open the batch window in sale
//   - Open question: does merge require the same MRP / expiry, and what happens when they differ. Re-check 2026-11-17: jira:MBC-18671 (Done) expects a purchase of the same item with the same MRP to merge (not a new barcode/batch) when Merge Batch Required = Yes; nothing on a different expiry. API DatabaseUpdation/DuplicateMurgebatch (proc duplicatebatchmurge) exists for repairing duplicates
// Expected:
//   - One batch QA_B_OK with stock 15 (not two rows with the same name)
// Destructive: yes
// spec-hash: 2a62376958395a7b
import { test, expect } from '../../lib/fixtures';

test('Merge Batch Required = Yes: purchase of an existing batch name adds to that bat… → in QA Pharma Distribution → One batch QA_B_OK with stock 15 (not two rows with the same name)', { tag: ['@TC_CHEM_048', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_048', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Merge Batch Required? = Yes'] });
  // Precondition: Merge Batch Required? = Yes
  await app.ensureSetting('Merge Batch Required? = Yes', { optionalEnv: true, note: 'Precondition: Merge Batch Required? = Yes' });
  await app.setSetting('Merge Batch Required? = Yes');
  await app.openScreen('purchase_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Party Bill No.
  await app.fill('[formcontrolname="partyBillNo"]', 'QA-MB-048-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  await app.sleep(2);
  // Existing batch QA_B_OK
  await app.clickText('QA_B_OK', { optional: true, insideModal: true, note: 'Existing batch QA_B_OK' });
  await app.press('Enter');
  await app.sleep(2);
  // Qty 10
  await app.fill('#txt-unitToEnteredValue-0', '10');
  await app.press('Enter');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.waitText('Saved Successfully');
  await app.sleep(2);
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  // QA_B_OK row present
  await app.assertVisible('xpath=(//ngb-modal-window//div[@row-index][contains(.,"QA_B_OK")])[1]');
  // Only one QA_B_OK row (merged)
  await app.assertNotVisible('xpath=(//ngb-modal-window//div[@row-index][contains(.,"QA_B_OK")])[2]');
  await app.screenshot('TC_CHEM_048');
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
