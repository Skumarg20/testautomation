// TC_CHEM_022: Expired batch picked in sale shows "<item> <batch> Expired!"
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, expiry, negative, passed
// Preconditions:
//   - Settings: Rates Pick = Batchwise (batch-wise profile 1); expired items (CR 187) at default 3 = Indicate
//   - Data: QA_BATCH_ITEM batch QA_B_EXP (expired)
//   - Manual steps: Sale > Bill -> Create -> party -> QA_BATCH_ITEM -> pick / scan QA_B_EXP
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 ('<item> <batch> Expired!' processout.transaction.component.ts:8704-8706; workstyle 2 alert 'Batch Expired' Common.service.ts:2889-2900)
//   - Setting: Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure > Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate (default; the steps set it)
//   - Rates Pick = Batchwise (Pharma company default: Rates from master/batch = Batchwise)
//   - Data: QA_BATCH_ITEM batch QA_B_EXP exp 10-2026 (bought as 12-2028 in QA-RS2, expiry edited in Item > F4 > Batch List > F3)
// Expected:
//   - Message '<item> <batch> Expired!' (or 'Batch Expired' in workstyle 2); for a single-batch auto selection the text is '<batch name> Expired!' (processout.transaction.component.ts singleBatchSelection :17495-17529) and the item cell is re-opened for edit
// Destructive: yes
// spec-hash: 377401f3a1ca6e41
import { test, expect } from '../../lib/fixtures';

test('Expired batch picked in sale shows "<item> <batch> Expired!" → in QA Pharma Distribution → save → Message \'<item> <batch> Expired!\' (or \'Batch Expired\' in workstyle 2)…', { tag: ['@TC_CHEM_022', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_022', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Rates Pick = Batchwise', 'expired items (CR 187) at default 3 = Indicate', 'Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate'] });
  // Precondition: Rates Pick = Batchwise
  await app.ensureSetting('Rates Pick = Batchwise', { optionalEnv: true, note: 'Precondition: Rates Pick = Batchwise' });
  // Precondition: expired items (CR 187) at default 3 = Indicate
  await app.ensureSetting('expired items (CR 187) at default 3 = Indicate', { optionalEnv: true });
  // Precondition: Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate
  await app.ensureSetting('Allow Rate/ZERO Rate or Ban/Indicate for Expired Items = Indicate', { optionalEnv: true });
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
  // Bill Settings (gear icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.sleep(2.5);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Expiry & MFG4: Configure
  await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']');
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  // Expired Items = Indicate (default)
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Indicate');
  await app.sleep(0.8);
  await app.assertValue('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Indicate');
  // Save the Expiry & MFG4 settings
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(3);
  // Close the settings panel
  await app.press('Escape', { optional: true });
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
  // Type QA_B_EXP in the batch window search
  await app.press('Q', { note: 'Type QA_B_EXP in the batch window search' });
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('E');
  await app.press('X');
  await app.press('P');
  await app.sleep(2);
  // QA_B_EXP is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]', { note: 'QA_B_EXP is the highlighted batch' });
  // Select QA_B_EXP
  await app.press('Enter', { note: 'Select QA_B_EXP' });
  await app.sleep(2);
  // Message 'QA_B_EXP Expired!'
  await app.waitText('QA_B_EXP Expired!');
  await app.screenshot('TC_CHEM_022');
  // Batch window stays open
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]', { note: 'Batch window stays open' });
  // The expired batch is not put on the line
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_EXP")])[1]', { note: 'The expired batch is not put on the line' });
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
