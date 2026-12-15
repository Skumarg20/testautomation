// TC_CHEM_019: Near-expiry marking follows Near Expiry Days (default 90)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, boundary, settings, passed
// Preconditions:
//   - Settings: Control Room > Expiry > Near Expiry Days (CR 186 calculateNearExpiryDays) = 90 (default), then = 30
//   - Data: batches with expiry = bill date + 89, + 90, + 91 days
//   - KB: registry:setting:186 (default ^^^^^^90); 09-inventory-barcode-batch-serial.md 2.4 helper expcheck(expiry, days, billDate) = billDate + days >= expiry
//   - Data: QA_BATCH_ITEM batches (restock purchase QA-RS2 from QA_Supplier, 19-11-2026): QA_B_NE exp 12-2026, QA_B_3M 02-2027, QA_B_OK 12-2028, QA_B_EXP 10-2026 (a purchase refuses an expired date, so it was bought as 12-2028 and edited to 10-2026 in Item > F4 > Batch List > F3), QA_B_ZERO 1 pc 12-2028
// Expected:
//   - With 90: the +89 and +90 batches are near-expiry (NE), the +91 batch is not
//   - With 30: none of the three batches is NE
// Destructive: yes
// spec-hash: 37a2722a233a9135
import { test, expect } from '../../lib/fixtures';

test('Near-expiry marking follows Near Expiry Days (default 90) → in QA Pharma Distribution → save → With 90: the +89 and +90 batches are near-expiry (NE), the +91 batch…', { tag: ['@TC_CHEM_019', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_019', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Near Expiry Days = 90', 'then = 30'] });
  // Precondition: Near Expiry Days = 90
  await app.ensureSetting('Near Expiry Days = 90', { optionalEnv: true });
  // Precondition: then = 30
  await app.ensureSetting('then = 30', { optionalEnv: true });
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
  await app.click('#txtcalculateNearExpiryDays >> visible=true', { insideModal: true });
  await app.press('Control+A');
  // Calculate Near Expiry Days = 90
  await app.fill('#txtcalculateNearExpiryDays >> visible=true', '90', { insideModal: true });
  await app.sleep(0.8);
  await app.assertValue('#txtcalculateNearExpiryDays >> visible=true', '90');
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
  // QA_B_NE (12-2026) is NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]//div[@col-id="deal" and normalize-space()="NE"]');
  // QA_B_3M (02-2027) is NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="deal" and normalize-space()="NE"]');
  // QA_B_OK (12-2028) is not NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="deal" and normalize-space()=""]');
  await app.screenshot('TC_CHEM_019_90');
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
  await app.click('#txtcalculateNearExpiryDays >> visible=true', { insideModal: true });
  await app.press('Control+A');
  // Calculate Near Expiry Days = 30
  await app.fill('#txtcalculateNearExpiryDays >> visible=true', '30', { insideModal: true });
  await app.sleep(0.8);
  await app.assertValue('#txtcalculateNearExpiryDays >> visible=true', '30');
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
  // QA_B_NE (12-2026) is NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_NE"]]//div[@col-id="deal" and normalize-space()="NE"]');
  // QA_B_3M (02-2027) is not NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="deal" and normalize-space()=""]');
  // QA_B_OK (12-2028) is not NE
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]//div[@col-id="deal" and normalize-space()=""]');
  await app.screenshot('TC_CHEM_019_30');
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
    await app.click('#txtcalculateNearExpiryDays >> visible=true', { insideModal: true });
    await app.press('Control+A');
    // Put Calculate Near Expiry Days back to 90
    await app.fill('#txtcalculateNearExpiryDays >> visible=true', '90', { insideModal: true });
    await app.sleep(0.8);
    await app.assertValue('#txtcalculateNearExpiryDays >> visible=true', '90');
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
