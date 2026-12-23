// TC_CHEM_021: Near Expired Items on Billing = Ban: near-expiry batch cannot be picked
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, expiry, settings, negative, app_defect
// Preconditions:
//   - Settings: Near Expired Items on Billing (CR 70) = Ban (lookup 1090 id 2)
//   - Data: QA_BATCH_ITEM batch QA_B_NE
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 (batch picker bans on == '2', processinbatch.component.ts:1087); lookup 1090/2 Ban
//   - Note: Profiler.cs:460 comment says 'Ban- 1 /Indicate- 2' and conflicts with the lookup; test both values and record which one bans
//   - Setting: Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure > Near By On Sale & Purchase Bill Setting = Ban (the steps set it and put Indicate back)
//   - Data: QA_BATCH_ITEM batch QA_B_NE exp 12-2026 (restock purchase QA-RS2)
// Expected:
//   - The near-expiry batch is refused in the picker and not added to the grid
// Known issue: yes
// Destructive: yes
// spec-hash: a70afbefdb6ca98f
import { test, expect } from '../../lib/fixtures';

test('Near Expired Items on Billing = Ban: near-expiry batch cannot be picked → in QA Pharma Distribution → save → The near-expiry batch is refused in the picker and not added to the g…', { tag: ['@TC_CHEM_021', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_021', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Near Expired Items on Billing = Ban', 'Near By On Sale & Purchase Bill Setting = Ban'] });
  // Precondition: Near Expired Items on Billing = Ban
  await app.ensureSetting('Near Expired Items on Billing = Ban', { optionalEnv: true });
  // Precondition: Near By On Sale & Purchase Bill Setting = Ban
  await app.ensureSetting('Near By On Sale & Purchase Bill Setting = Ban', { optionalEnv: true });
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
  // Near By On Sale & Purchase Bill Setting = Ban
  await app.select('#nearExpiredItemsonBilling', 'Ban');
  await app.sleep(0.8);
  await app.assertValue('#nearExpiredItemsonBilling >> visible=true', 'Ban');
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
  // Type QA_B_NE in the batch window search
  await app.press('Q', { note: 'Type QA_B_NE in the batch window search' });
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('N');
  await app.press('E');
  await app.sleep(2);
  // QA_B_NE is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]', { note: 'QA_B_NE is the highlighted batch' });
  // Select QA_B_NE
  await app.press('Enter', { note: 'Select QA_B_NE' });
  await app.sleep(2);
  // Warning 'Near Expiry => Expired On :Dec 2026'
  await app.waitText('Near Expiry => Expired On');
  await app.screenshot('TC_CHEM_021');
  // With Ban the near-expiry batch must not be put on the line
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_NE")])[1]', { note: 'With Ban the near-expiry batch must not be put on the line' });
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
    // Put Near By back to Indicate
    await app.select('#nearExpiredItemsonBilling', 'Indicate');
    await app.sleep(0.8);
    await app.assertValue('#nearExpiredItemsonBilling >> visible=true', 'Indicate');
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
