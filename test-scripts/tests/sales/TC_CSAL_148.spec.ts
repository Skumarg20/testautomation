// TC_CSAL_148: Ask Original/Duplicate For Print = Yes asks which copies to print
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, print, passed
// Preconditions:
//   - Settings: Control Room > Ask Original/Duplicate For Print = Yes (CR 4175, default No)
//   - Manual steps: open a bill -> Print
//   - KB: careportal:307464; system-kb transaction.md askDuplicateprint (Original Copy, Duplicate copy, triplicate, extra)
//   - Settings: Control Room > ASK ORIGINAL/DUPLICATE FOR PRINT = Yes (was No; set by the steps, put back to No at the end)
//   - Data: the steps save their own bill (Cash Account, 1 x QA_Item_GST5) and use the Print popup that follows the save
// Expected:
//   - Print window with Original / Duplicate / Triplicate / Extra choices; with No it prints directly in the default copy
// Destructive: yes
// spec-hash: 58f110cbd874a70d
import { test, expect } from '../../lib/fixtures';

test('Ask Original/Duplicate For Print = Yes asks which copies to print → in QA Automobile → set ASK ORIGINAL/DUPLICATE FOR PRINT = Yes → Print window with Original / Duplicate / Triplicate / Extra choices…', { tag: ['@TC_CSAL_148', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_148', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Ask Original/Duplicate For Print = Yes'] });
  // Precondition: Ask Original/Duplicate For Print = Yes
  await app.ensureSetting('Ask Original/Duplicate For Print = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Ask Original/Duplicate For Print = Yes (was No)
  await app.setSetting('ASK ORIGINAL/DUPLICATE FOR PRINT = Yes');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // If the list is still open, Enter on the found item
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space(.)="QA_Item_GST5"]', optional: true });
  await app.sleep(2, { optional: true });
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Cursor in Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(2);
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(3);
  // Print popup after save
  await app.waitText('Select Format');
  // Print
  await app.click('role=button:P Print', { insideModal: true });
  // The app asks which copies to print
  await app.waitText('Original Copy');
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//*[normalize-space(text())="Duplicate copy"]');
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//*[normalize-space(text())="Triplicate For Assessee"]');
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//*[normalize-space(text())="Extra Copy"]');
  await app.screenshot('TC_CSAL_148_8808');
  await app.cleanup(async () => {
    // Close the copies window without printing
    await app.press('Escape');
    await app.sleep(2);
    // Close the Print popup
    await app.press('Escape');
    await app.sleep(2);
    // Close the next bill's party window
    await app.press('Escape');
    await app.sleep(1);
    // Close the empty bill
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    // Put the setting back
    await app.setSetting('ASK ORIGINAL/DUPLICATE FOR PRINT = No');
  });
});
