// TC_CPUR_036: Bill Discount field appears only when ticked in 'Ask Bill Discount & Item Discount on Billing'
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, discount, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Bill Settings -> Ask Bill Discount & Item Discount on Billing -> Configure -> tick / untick Bill Discount
//   - Manual steps: Create purchase bill and look at the footer
//   - KB: careportal:296609#0, careportal:303319#0, careportal:303323#0
// Expected:
//   - Ticked: Bill Discount % (and amount when chosen) fields shown; unticked: hidden
// Destructive: yes
// spec-hash: 5d0b0f2554c0aa1c
import { test, expect } from '../../lib/fixtures';

test('Bill Discount field appears only when ticked in \'Ask Bill Discount & Item Disco… → in QA GST Chemist → save → Ticked: Bill Discount % (and amount when chosen) fields shown; untick…', { tag: ['@TC_CPUR_036', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_036', createsData: false });
  await app.useCompany('QA GST Chemist');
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-CPUR-036');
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
  // Batch QAB036
  await app.press('Q', { note: 'Batch QAB036' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('3');
  await app.press('6');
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
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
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
  await app.press('Tab');
  await app.sleep(1);
  // Bill Discount % shown (ticked by default)
  await app.assertVisible('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  await app.press('1');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // 10% of 1,000 = 100
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]', '100');
  // Purchase Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Purchase Bill Setting');
  await app.click('xpath=//*[contains(normalize-space(.),"Ask Bill Discount & Item Discount on Billing")]/following::button[contains(normalize-space(.),"Configure")][1]');
  await app.sleep(1.5);
  // Untick Bill Discount
  await app.click('xpath=//ngb-modal-window//label[contains(normalize-space(.),"Bill Discount")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(2);
  // Unticked: no Bill Discount field
  await app.assertNotVisible('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.screenshot('TC_CPUR_036');
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//*[contains(normalize-space(.),"Ask Bill Discount & Item Discount on Billing")]/following::button[contains(normalize-space(.),"Configure")][1]', { optional: true });
    // Tick Bill Discount back
    await app.click('xpath=//ngb-modal-window//label[contains(normalize-space(.),"Bill Discount")]', { optional: true, insideModal: true });
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { optional: true, insideModal: true });
    await app.press('Escape');
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
