// TC_CPUR_049: Item merge does not merge rows that differ in size/batch (different stock lines)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, stock, regression, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Item merge in purchase = Yes
//   - Data: item with two different batches/sizes at the same rate
//   - Manual steps: purchase bill -> same item with two different batches/sizes and different qty -> Save
//   - Answered from KB: jira:MBC-16426 (bug, Done) - rows of the same item with different size/brand were wrongly merged when the purchase bill was saved; the fix keeps them separate (same defect as MBC-16407 / support:MB-36870).
//   - KB: jira:MBC-16407, support:MB-36870, jira:MBC-13417, jira:MBC-3994; jira:MBC-16426 (Done: size/brand rows of the same item were merged at save)
// Expected:
//   - Rows with different batch/size stay separate and each batch/size gets its own stock
// Destructive: yes
// spec-hash: e796b279a9417868
import { test, expect } from '../../lib/fixtures';

test('Item merge does not merge rows that differ in size/batch (different stock lines) → in QA GST Chemist → Rows with different batch/size stay separate and each batch/size gets…', { tag: ['@TC_CPUR_049', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_049', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Item merge in purchase = Yes'] });
  // Precondition: Item merge in purchase = Yes
  await app.ensureSetting('Item merge in purchase = Yes', { optionalEnv: true });
  // Precondition (QA value No; put back)
  await app.setSetting('Item merge in purchase = Yes');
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
  await app.fill('[formcontrolname="entryNo"]', 'QA49{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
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
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  // Batch cell
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
  // Batch QAB049A{now}
  await app.fill('#txt-batchLinkID-0', 'QAB049A{now}', { note: 'Batch QAB049A{now}' });
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 4
  await app.fill('#txt-quantity-0', '4', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 50
  await app.fill('#txt-salePurchaseRate-0', '50', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Product cell
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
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
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  // Batch cell
  await app.assertVisible('#txt-batchLinkID-1', { note: 'Batch cell' });
  // Batch QAB049B{now}
  await app.fill('#txt-batchLinkID-1', 'QAB049B{now}', { note: 'Batch QAB049B{now}' });
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 6
  await app.fill('#txt-quantity-1', '6', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  // Rate 50
  await app.fill('#txt-salePurchaseRate-1', '50', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Row 1 qty 4
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"4")]');
  // Row 2 kept (not merged)
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1][contains(.,"QA_Item_GST12")]');
  // Row 2 qty 6
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="quantity"])[1][contains(.,"6")]');
  await app.screenshot('TC_CPUR_049_grid');
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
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
    // Put back
    await app.setSetting('Item merge in purchase = No');
  });
});
