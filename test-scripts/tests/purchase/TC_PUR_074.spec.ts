// TC_PUR_074: Bill discount % and amount fields together with item discount
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-10 (question)
// Expected:
//   - UNVERIFIED formula
// Destructive: yes
// spec-hash: f7025c7364ec8e66
import { test, expect } from '../../lib/fixtures';

test('Bill discount % and amount fields together with item discount → in QA GST Chemist → UNVERIFIED formula', { tag: ['@TC_PUR_074', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_074', createsData: false });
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-074-1');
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
  // Batch QAB074
  await app.press('Q', { note: 'Batch QAB074' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('7');
  await app.press('4');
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
  // Batch Details window
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Total Item Disc. 100.00 (taxable 900)
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"100.00")][1]');
  // Bill Discount %
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  await app.press('5');
  await app.press('Tab');
  await app.sleep(2);
  // 900 x 5% = 45
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]', '45');
  // CGST 51.30
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"51.30")][1]');
  // SGST 51.30
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"51.30")][1]');
  // Invoice Value 957.60
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"957.60")]');
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  await app.press('Backspace');
  await app.press('Tab');
  await app.sleep(1);
  // Bill Discount Amount
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]');
  await app.press('Control+A');
  await app.press('5');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Taxable 850: CGST 51.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"51.00")][1]');
  // SGST 51.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"51.00")][1]');
  // Invoice Value 952.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"952.00")]');
  await app.screenshot('TC_PUR_074');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
