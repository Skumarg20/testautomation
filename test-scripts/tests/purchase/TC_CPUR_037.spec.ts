// TC_CPUR_037: Bill discount 5% on goods value 1,000 (12% GST, exclusive) gives tax 114 and total 1,064
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, calculation, discount, gst, passed
// Preconditions:
//   - Settings: Bill Discount ticked
//   - Manual steps: purchase bill item 12% qty 10 rate 100 -> Bill Discount 5%
//   - KB: calculation-catalog BR-C07 (bill-discount share bd = T x pct / 100; tax on T - bd), careportal:296609#0
//   - Data: registered local supplier QA_Supplier_Reg (an unregistered supplier gets no GST on purchase)
// Expected:
//   - Bill discount 50.00; taxable 950.00; GST 114.00; bill value 1,064.00
// spec-hash: 056c2ef3856b259f
import { test, expect } from '../../lib/fixtures';

test('Bill discount 5% on goods value 1,000 (12% GST, exclusive) gives tax 114 and to… → in QA GST Pharma Distribution → Bill discount 50.00; taxable 950.00; GST 114.00; bill value 1,064.00', { tag: ['@TC_CPUR_037', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_037', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('P');
  await app.press('3');
  await app.press('7');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  // Take the item
  await app.press('Enter');
  // Cursor on Batch
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Cursor on Batch' });
  // New batch QAB37
  await app.press('Q', { note: 'New batch QAB37' });
  await app.press('A');
  await app.press('B');
  await app.press('3');
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12-2028
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Rate
  await app.press('Enter');
  await app.sleep(1.2);
  // Rate popup: Don't Store
  await app.press('Enter');
  await app.sleep(1.2);
  // Disc %
  await app.press('Enter');
  await app.sleep(1.5);
  // Batch details (MRP / sale rate)
  await app.waitText('Batch Details', { note: 'Batch details (MRP / sale rate)' });
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.sleep(1);
  // Before discount: CGST 6% of 1000
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Bill Discount %
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  // Bill discount 5%
  await app.press('5');
  await app.press('Tab');
  await app.sleep(2);
  // Bill Disc. Amt. 50
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]', '50');
  // CGST 6% of 950
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="57.00"]');
  // SGST 6% of 950
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="57.00"]');
  // Invoice value 950 + 114 = 1,064.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,064.00")]');
  // Bill Value 1064
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillValue")]', '1064');
  await app.screenshot('TC_CPUR_037');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
