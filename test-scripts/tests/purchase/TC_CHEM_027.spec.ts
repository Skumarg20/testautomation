// TC_CHEM_027: Expiry date format MM/YYYY: purchase batch window accepts 12/2027 and rejects 13/2027
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, purchase, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Expiry date format (CR 176, index 4 ID 1 = MM/yyyy) = MM/YYYY (default)
//   - Manual steps: Purchase > Bill -> Create -> supplier -> item -> batch window -> Expiry
//   - KB: registry:setting:176 ('4 index-ID(1 - MM/yyyy,2-dd/MM/yyyy) ... Only For Batch/MFG & Expiry Date'); screen TransactionInBatchComponent
// Expected:
//   - 12/2027 is accepted and shown as 12/2027; month 13 is rejected
// Destructive: yes
// spec-hash: 80cbbc648b796a92
import { test, expect } from '../../lib/fixtures';

test('Expiry date format MM/YYYY: purchase batch window accepts 12/2027 and rejects 1… → in QA Pharma Distribution → 12/2027 is accepted and shown as 12/2027; month 13 is rejected', { tag: ['@TC_CHEM_027', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_027', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['index 4 ID 1 = MM/yyyy) = MM/YYYY'] });
  // Precondition: index 4 ID 1 = MM/yyyy) = MM/YYYY
  await app.ensureSetting('index 4 ID 1 = MM/yyyy) = MM/YYYY', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAPB{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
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
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_BATCH_ITEM"]');
  // Take QA_BATCH_ITEM
  await app.press('Enter');
  await app.sleep(2);
  // Batch cell
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
  // Batch QA_B_N27 (new batch)
  await app.press('Q', { note: 'Batch QA_B_N27 (new batch)' });
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('N');
  await app.press('2');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1.5);
  // Expiry 13/2027
  await app.press('1');
  await app.press('3');
  await app.press('2');
  await app.press('0');
  await app.press('2');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_CHEM_027_bad');
  // 13/2027 refused: cursor does not move on to Qty
  await app.assertNotVisible('#txt-quantity-0:focus');
  await app.press('Control+a');
  // Expiry 12/2027
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('0');
  await app.press('2');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(2);
  // 12/2027 accepted: Qty next
  await app.assertVisible('#txt-quantity-0');
  // Expiry shown as 12/2027
  await app.assertVisible('xpath=//div[@row-index="0"]//*[contains(.,"12/2027")]');
  await app.screenshot('TC_CHEM_027_ok');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
