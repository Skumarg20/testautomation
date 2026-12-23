// TC_CHEM_023: Expired items setting values (zero rate / ban / indicate) each change the expired-batch behaviour
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, settings, passed
// Preconditions:
//   - Settings: Control Room > Expiry > allowRateZERORateorBanIndicateforExpiredItems (CR 187) set in turn to each offered value (default 3 = Indicate)
//   - Data: QA_BATCH_ITEM batch QA_B_EXP
//   - KB: registry:setting:187 ('//6-default 3-Indicate'); 09-inventory-barcode-batch-serial.md section 7 lists the meaning of the other values as unresolved
//   - Open question: what exactly do the values 'Zero Rate' and 'Ban' do (rate forced to 0? batch refused?). Re-check 2026-11-17: registry:setting:187 has no backend reader and its model property has no static caller; a separate registry:setting:69 'Expired Items on Billing.' (Ban-1 / Indicate-2, default T^^^^^^2) is NOT FOUND in code; 09-inventory-barcode-batch-serial.md 2.4 shows the live messages '<item> <batch> Expired!' and AlertMsg.ExpiredBatch 'Batch Expired'. No doc states what each value should do
//   - Setting changed by the steps on the sale bill (Bill Settings > Advance Setting > Expiry & MFG4 > Configure), last value put back to Indicate (default)
// Expected:
//   - Allow Rate/ZERO Rate or Ban/Indicate for Expired Items offers Ask / Ban / Indicate only (no Zero Rate value)
//   - With every value (Ask, Ban, Indicate) the expired batch QA_B_EXP is refused: message QA_B_EXP Expired!, batch window stays open, batch not put on the line (the setting has no effect)
// Destructive: yes
// spec-hash: 05b11e6113866641
import { test, expect } from '../../lib/fixtures';

test('Expired items setting values (zero rate / ban / indicate) each change the expir… → in QA Pharma Distribution → save → Allow Rate/ZERO Rate or Ban/Indicate for Expired Items offers Ask / B…', { tag: ['@TC_CHEM_023', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_023', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['allowRateZERORateorBanIndicateforExpiredItems (CR 187) set in turn to each offered value (default 3 = Indicate)'] });
  // Precondition: allowRateZERORateorBanIndicateforExpiredItems (CR 187) set in turn to each offered value (default 3 = Indicate)
  await app.ensureSetting('allowRateZERORateorBanIndicateforExpiredItems (CR 187) set in turn to each offered value (default 3 = Indicate)', { optionalEnv: true });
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
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // The setting offers exactly Ask / Ban / Indicate (no Zero Rate value)
  await app.assertOptions('#allowRateZERORateorBanIndicateforExpiredItems >> visible=true', 'Ask | Ban | Indicate');
  // Expired Items = Ask
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Ask');
  await app.sleep(2);
  await app.assertValue('xpath=//ngb-modal-window//select[@id="allowRateZERORateorBanIndicateforExpiredItems"]', 'Ask');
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
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Click the QA_B_EXP row
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="batchName"]', { insideModal: true });
  await app.sleep(1.5);
  // QA_B_EXP is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]', { note: 'QA_B_EXP is the highlighted batch' });
  // Select QA_B_EXP
  await app.press('Enter', { note: 'Select QA_B_EXP' });
  await app.sleep(2);
  // Message 'QA_B_EXP Expired!'
  await app.waitText('QA_B_EXP Expired!');
  await app.screenshot('TC_CHEM_023_Ask');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Expired Items = Ban
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Ban');
  await app.sleep(2);
  await app.assertValue('xpath=//ngb-modal-window//select[@id="allowRateZERORateorBanIndicateforExpiredItems"]', 'Ban');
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
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Click the QA_B_EXP row
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="batchName"]', { insideModal: true });
  await app.sleep(1.5);
  // QA_B_EXP is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]', { note: 'QA_B_EXP is the highlighted batch' });
  // Select QA_B_EXP
  await app.press('Enter', { note: 'Select QA_B_EXP' });
  await app.sleep(2);
  // Message 'QA_B_EXP Expired!'
  await app.waitText('QA_B_EXP Expired!');
  await app.screenshot('TC_CHEM_023_Ban');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Expired Items = Indicate
  await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Indicate');
  await app.sleep(2);
  await app.assertValue('xpath=//ngb-modal-window//select[@id="allowRateZERORateorBanIndicateforExpiredItems"]', 'Indicate');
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
  await app.sleep(5);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending Challans of the party, if shown: Esc Close
  await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Click the QA_B_EXP row
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="batchName"]', { insideModal: true });
  await app.sleep(1.5);
  // QA_B_EXP is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]', { note: 'QA_B_EXP is the highlighted batch' });
  // Select QA_B_EXP
  await app.press('Enter', { note: 'Select QA_B_EXP' });
  await app.sleep(2);
  // Message 'QA_B_EXP Expired!'
  await app.waitText('QA_B_EXP Expired!');
  await app.screenshot('TC_CHEM_023_Indicate');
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
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Shortcut: new Sale Bill
    await app.press('Alt+N');
    await app.waitText('Party Name');
    await app.sleep(5);
    // Bill date
    await app.click('xpath=//input[contains(@class,"mydate")]');
    await app.sleep(1);
    // Date -> party list
    await app.press('Enter');
    await app.waitText('Select Party');
    // Party QA_Party_Debtor
    await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
    await app.press('Enter');
    await app.sleep(3);
    // Pending Challans of the party, if shown: Esc Close
    await app.click('xpath=//ngb-modal-window[contains(.,"Pending Challans")]//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(1);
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
    // Make sure Expired Items is back to Indicate
    await app.select('#allowRateZERORateorBanIndicateforExpiredItems', 'Indicate');
    await app.sleep(2);
    await app.assertValue('xpath=//ngb-modal-window//select[@id="allowRateZERORateorBanIndicateforExpiredItems"]', 'Indicate');
    // Save the Expiry & MFG4 settings
    await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
    await app.sleep(3);
    // Close the settings panel
    await app.press('Escape', { optional: true });
    await app.sleep(2);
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
