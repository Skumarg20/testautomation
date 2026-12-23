// TC_CPUR_035: Item discount % reduces the line amount before GST
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, calculation, discount, passed
// Preconditions:
//   - Settings: Ask Bill Discount & Item Discount on Billing -> Configure -> Item Discount ticked
//   - Manual steps: purchase bill item 12% qty 10 rate 100 disc 10% (exclusive)
//   - KB: careportal:296609#0, calculation-catalog BR-C07 (taxable base = amount - item discounts)
// Expected:
//   - Line Amount 1,000.00 (gross) with Total Item Disc. 100.00; taxable 900.00; CGST 54.00 + SGST 54.00 = GST 108.00; bill value 1,008.00
// spec-hash: 989acb9b8dcaee35
import { test, expect } from '../../lib/fixtures';

test('Item discount % reduces the line amount before GST → in QA GST Chemist → Line Amount 1,000.00 (gross) with Total Item Disc. 100.00; taxable 90…', { tag: ['@TC_CPUR_035', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_035', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier (registered, GSTIN)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier (registered, GSTIN)' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-T035');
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
  // Batch QAT35
  await app.press('Q', { note: 'Batch QAT35' });
  await app.press('A');
  await app.press('T');
  await app.press('3');
  await app.press('5');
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
  // Disc 1 % 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  // Batch Details window (MRP / sale rate of the new batch)
  await app.waitText('Batch Details', { note: 'Batch Details window (MRP / sale rate of the new batch)' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Disc 1 % 10.00 on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" or @col-id="discount1Percentage"][contains(.,"10.00")] | //div[@row-index="0"][contains(.,"10.00")]');
  // Total Item Disc. 100.00
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"100.00")][1]');
  // CGST 54.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"54.00")][1]');
  // SGST 54.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"54.00")][1]');
  // Bill value 1,008.00 = taxable 900.00 + GST 108.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,008.00")]');
  await app.screenshot('TC_CPUR_035');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
