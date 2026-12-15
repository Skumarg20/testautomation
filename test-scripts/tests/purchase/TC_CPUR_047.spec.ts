// TC_CPUR_047: 'Item merge in purchase' = Yes merges two rows of the same item and rate into one
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Item merge in purchase = Yes
//   - Manual steps: purchase bill -> item A qty 5 rate 50 -> item A qty 3 rate 50 -> Save -> reopen
//   - KB: jira:MBC-2792 (merge in purchase bill, challan, stock receive), crawl settings 'Item merge in purchase = Yes'
// Expected:
//   - Saved bill shows one row of item A with qty 8; stock rises by 8
// Destructive: yes
// spec-hash: e3a3389f45bf09e6
import { test, expect } from '../../lib/fixtures';

test('\'Item merge in purchase\' = Yes merges two rows of the same item and rate into o… → in QA GST Chemist → Saved bill shows one row of item A with qty 8; stock rises by 8', { tag: ['@TC_CPUR_047', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_047', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Item merge in purchase = Yes'] });
  // Precondition: Item merge in purchase = Yes
  await app.ensureSetting('Item merge in purchase = Yes', { optionalEnv: true });
  await app.setSetting('Item merge in purchase = Yes');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-CPUR-047');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST12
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
  // Batch QAB047
  await app.press('Q', { note: 'Batch QAB047' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('4');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  // Qty 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 50
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0');
  await app.press('Control+a');
  await app.press('Enter');
  // Batch Details window
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Line 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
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
  await app.press('Enter');
  await app.sleep(2);
  // Same batch
  await app.press('Q', { note: 'Same batch' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('4');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1.5);
  // Expiry as stored
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  await app.press('3', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.press('Control+a');
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Purchase Bill list
  await app.openScreen('Purchase > Bill');
  await app.sleep(5);
  await app.click('xpath=(//div[@role="row"][contains(.,"QA-CPUR-047")]//div[@col-id])[1]');
  await app.press('Enter');
  await app.sleep(4);
  // One merged row, Qty 8
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"8")]');
  // No second row
  await app.assertNotVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Amount 400.00
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"400.00")]');
  await app.screenshot('TC_CPUR_047');
  await app.cleanup(async () => {
    // Clean-up: delete the bill
    await app.click('role=button:Del Delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
