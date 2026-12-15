// TC_CHEM_149: Purchase with an already expired batch shows a warning
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:chemist, trade:pharma, purchase, expiry, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Near Expired Items on Billing = Indicate
//   - Data: batch expiry last month
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 (purchase side: transactionin.component.ts:12055-12075 '== 1 shows a confirmation, otherwise bans')
// Expected:
//   - Indicate: confirmation shown, can continue. Ban: row refused
// Destructive: yes
// spec-hash: 71a004ecc3cc2c12
import { test, expect } from '../../lib/fixtures';

test('Purchase with an already expired batch shows a warning → in QA GST Chemist → set Near Expired Items on Billing = Indicate → Indicate: confirmation shown, can continue. Ban: row refused', { tag: ['@TC_CHEM_149', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_149', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Near Expired Items on Billing = Indicate'] });
  // Precondition: Near Expired Items on Billing = Indicate
  await app.ensureSetting('Near Expired Items on Billing = Indicate', { optionalEnv: true });
  // runner restores
  await app.setSetting('Near Expired Items on Billing = Indicate');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-C149-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  await app.press('Q');
  await app.press('B');
  await app.press('1');
  await app.press('4');
  await app.press('9');
  await app.press('E');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('0');
  await app.press('1');
  await app.press('2');
  await app.press('6');
  // Expiry entered
  await app.press('Enter');
  await app.sleep(1.5);
  // Indicate: confirmation about the expired batch
  await app.waitText('Expired', { note: 'Indicate: confirmation about the expired batch' });
  await app.screenshot('TC_CHEM_149_indicate');
  // Yes continues
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Row continues to Qty
  await app.assertVisible('#txt-quantity-0');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
  await app.setSetting('Near Expired Items on Billing = Ban');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-C149B-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  await app.press('Q');
  await app.press('B');
  await app.press('1');
  await app.press('4');
  await app.press('9');
  await app.press('F');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('0');
  await app.press('1');
  await app.press('2');
  await app.press('6');
  // Expiry entered
  await app.press('Enter');
  await app.sleep(1.5);
  // Ban: expired batch refused
  await app.waitText('Expired', { note: 'Ban: expired batch refused' });
  // Row not accepted
  await app.assertNotVisible('#txt-quantity-0:focus');
  await app.screenshot('TC_CHEM_149_ban');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
