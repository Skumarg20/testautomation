// TC_CSAL_042: Discount cascade order - volume, disc 1, disc 2, bill disc 1, bill disc 2 (1000 gives taxable 50)
// Source YAML: test-cases/trades/common_sale.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Volume discount 1 and 2 = Lumpsum; Item Discount2 ticked; bill discount slabs 1 and 2 enabled
//   - Data: item with 0% tax (or tax-free), rate 1000, qty 1
//   - Manual steps: Sale > Bill -> item -> vol disc 100 + 100 -> Disc1 50% -> Disc2 50% -> Tab -> bill disc 50% + 50%
//   - KB: transaction-flow.md 7ac worked example (hand-computed)
//   - Data used: QA_Item_GST12 with the rate typed as 1000 in a non-GST company (no tax, like the 0% item of the case)
//   - Settings: Volume Discount 1st?/2nd? #1 = Lumpsum, Allow to modify Rate and Discount = Allow (library puts them back); Item Discount2 / Bill Discount2 ticked in Sale Bill Setting and unticked in the clean-up
// Expected:
//   - Vol 200 -> disc1 = 800 x 50% = 400 -> disc2 = 400 x 50% = 200 -> base 200 -> bill1 = 100 -> bill2 = 50 -> taxable 50.00
// Sources: TC_CSAL_043 / TC_CSAL_044 (QA Billing General / QA Grocery, passed), TC_032 + TC_040 (discount cells, Sale Bill Setting)
// Status: not run yet (written 2026-12-11 from passing siblings)
import { test, expect } from '../../lib/fixtures';

test('Discount cascade → QA Billing General → Vol. Disc 1/2 Lumpsum, Item Discount2 and Bill Discount2 on → QA_Item_GST12 qty 1 rate 1000 → vol 100 + 100, disc1 50%, disc2 50%, bill disc 50% + 50% → Volume Disc. 200, Item Disc. 400 / 200, Invoice Value 50.00', { tag: ['@TC_CSAL_042', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_042', createsData: true });
  // Open the QA test company QA Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA Billing General');
  // Control Room: Volume Discount 1st? #1 = Lumpsum for this test (Vol. Disc1 in rupees; put back after it)
  await app.ensureSetting('Volume Discount 1st? #1 = Lumpsum');
  // Control Room: Volume Discount 2nd? #1 = Lumpsum for this test (Vol. Disc2 in rupees; put back after it)
  await app.ensureSetting('Volume Discount 2nd? #1 = Lumpsum');
  // Control Room: Allow to modify Rate and Discount in Sale = Allow for this test (rate / discount cells are locked with Not Allow (TC_040); put back after it)
  await app.ensureSetting('Allow to modify Rate and Discount in Sale = Allow');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Sale Bill Setting: tick Item Discount, Item Discount2, Bill Discount2 (TC_032)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  await app.click('#itemDiscountSale:not(:checked)', { optional: true, insideModal: true });
  await app.click('#ItemDiscountDropdownSale:not(:checked)', { optional: true, insideModal: true });
  await app.click('#billdiscount2Sale:not(:checked)', { optional: true, insideModal: true });
  await app.click('#saleBillDiscountInAmount:checked', { optional: true, insideModal: true });
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(3);
  await app.assertVisible('[formcontrolname="billDiscountInPercent2"]');
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.2);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 1000
  await app.fill('#txt-salePurchaseRate-0', '1000');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // Disc 1 % 50: click the cell (a loss alert can move the cursor, TC_CSAL_043)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.press('Control+a', { target: '#txt-discount1-0' });
  await app.fill('#txt-discount1-0', '50');
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Disc 2 % 50: click the cell (a loss alert can move the cursor, TC_CSAL_043)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount2"]');
  await app.press('Control+a', { target: '#txt-discount2-0' });
  await app.fill('#txt-discount2-0', '50');
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Vol. Disc1 Rs 100: click the cell (a loss alert can move the cursor, TC_CSAL_043)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="volumediscount"]');
  await app.press('Control+a', { target: '#txt-volumediscount-0' });
  await app.fill('#txt-volumediscount-0', '100');
  await app.press('Enter', { target: '#txt-volumediscount-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Vol. Disc2 Rs 100: click the cell (a loss alert can move the cursor, TC_CSAL_043)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="volumediscount2"]');
  await app.press('Control+a', { target: '#txt-volumediscount2-0' });
  await app.fill('#txt-volumediscount2-0', '100');
  await app.press('Enter', { target: '#txt-volumediscount2-0' });
  await app.sleep(1.2);
  // Loss alert (below cost): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Bill discount 1 = 50 %
  await app.click('[formcontrolname="billDiscountInPercent"]');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.fill('[formcontrolname="billDiscountInPercent"]', '50');
  await app.press('Enter');
  await app.sleep(1.2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Bill discount 2 = 50 %
  await app.click('[formcontrolname="billDiscountInPercent2"]');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent2"]' });
  await app.fill('[formcontrolname="billDiscountInPercent2"]', '50');
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Cascade (transaction-flow.md 7ac): 1000 - vol (100 + 100) = 800; disc1 50% = 400 -> 400; disc2 50% = 200 -> 200;
  // bill disc1 50% = 100 -> 100; bill disc2 50% = 50 -> taxable 50.00; non-GST company: no tax, round off 0
  await app.assertVisible('xpath=//*[normalize-space()="Volume Disc."]/following::*[contains(normalize-space(),"200.00")][1]');
  await app.assertVisible('xpath=//*[normalize-space()="Item Disc. 1"]/following::*[contains(normalize-space(),"400.00")][1]');
  await app.assertVisible('xpath=//*[normalize-space()="Item Disc. 2"]/following::*[contains(normalize-space(),"200.00")][1]');
  // Invoice Value 50.00 (not 150.00 / 250.00)
  await expect(app.page.locator('div.bill-value-text').first()).toContainText(/(^|[^0-9.,])50\.00/, { timeout: 15_000 });
  await app.screenshot('TC_CSAL_042');
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting', { optional: true });
    await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { optional: true, insideModal: true });
    await app.click('#ItemDiscountDropdownSale:checked', { optional: true, insideModal: true });
    await app.click('#billdiscount2Sale:checked', { optional: true, insideModal: true });
    await app.press('F10', { optional: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
