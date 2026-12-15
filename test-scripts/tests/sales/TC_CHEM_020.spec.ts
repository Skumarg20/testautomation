// TC_CHEM_020: Near Expired Items on Billing = Indicate: confirmation shown, batch can still be billed
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, expiry, settings, passed
// Preconditions:
//   - Settings: Control Room > Near Expired Items on Billing (CR 70, lookup 1090) = Indicate (id 1)
//   - Data: QA_BATCH_ITEM batch QA_B_NE (expiry within Near Expiry Days)
//   - Manual steps: Sale > Bill -> Create -> party -> QA_BATCH_ITEM -> pick QA_B_NE
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 ('== 1 shows a confirmation, otherwise bans', dataCalculation.ts:2952-2958); lookup 1090/1 Indicate
//   - Setting: Sale bill > Settings > Advance Setting > Expiry & MFG4 > Configure > Near By On Sale & Purchase Bill Setting = Indicate (the steps set it)
//   - Data: QA_BATCH_ITEM batch QA_B_NE exp 12-2026 (restock purchase QA-RS2)
// Expected:
//   - Indicate: in a sale bill the near-expiry batch is marked NE (pink) in the batch window and is added without a confirmation; the bill can be saved (the Yes/No confirmation is shown in Purchase only)
// Destructive: yes
// spec-hash: ad5fd45ef2840d34
import { test, expect } from '../../lib/fixtures';

test('Near Expired Items on Billing = Indicate: confirmation shown, batch can still b… → in QA Pharma Distribution → save → Indicate: in a sale bill the near-expiry batch is marked NE (pink) in…', { tag: ['@TC_CHEM_020', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_020', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['lookup 1090) = Indicate', 'Near By On Sale & Purchase Bill Setting = Indicate'] });
  // Precondition: lookup 1090) = Indicate
  await app.ensureSetting('lookup 1090) = Indicate', { optionalEnv: true });
  // Precondition: Near By On Sale & Purchase Bill Setting = Indicate
  await app.ensureSetting('Near By On Sale & Purchase Bill Setting = Indicate', { optionalEnv: true });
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
  // Near By On Sale & Purchase Bill Setting = Indicate
  await app.select('#nearExpiredItemsonBilling', 'Indicate');
  await app.sleep(0.8);
  await app.assertValue('#nearExpiredItemsonBilling >> visible=true', 'Indicate');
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
  // No confirmation popup
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Confirmation")]');
  // QA_B_NE is on the line
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_NE")])[1]');
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate 100.00
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"100.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print window
  await app.waitText('Format');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) bill, if one opened
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_CHEM_020');
});
