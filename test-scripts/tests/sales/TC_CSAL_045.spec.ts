// TC_CSAL_045: Bill discount is spread over every line and reduces each line's taxable value
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, calculation, discount, gst, passed
// Preconditions:
//   - Data: item A 12% rate 100 qty 1, item B 5% rate 200 qty 1; exclusive calculation
//   - Manual steps: Sale > Bill -> both items -> bill discount 10% -> Save -> open GST summary / print preview
//   - KB: sales-purchase/07-discount-hierarchy 2.4 (bill discounts ARE allocated to lines); calculation-catalog BR-C07
//   - Settings: Calculation Type in Sale (#1) = Exclusive during the case, restored to Inclusive (grocery default)
// Expected:
//   - Taxable A = 90.00 (tax 10.80), taxable B = 180.00 (tax 9.00); total tax 19.80
// Destructive: yes
// spec-hash: 8fe13bfd307454af
import { test, expect } from '../../lib/fixtures';

test('Bill discount is spread over every line and reduces each line\'s taxable value → in QA GST Grocery → Taxable A = 90.00 (tax 10.80), taxable B = 180.00 (tax 9.00); total t…', { tag: ['@TC_CSAL_045', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_045', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  // Exclusive calculation for this case
  await app.setSetting('Calculation Type in Sale #1 = Exclusive');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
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
  await app.press('5');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-1');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 200
  await app.press('2');
  await app.press('0');
  await app.press('0');
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill Discount %
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")]');
  await app.press('Control+A');
  // Bill discount 10%
  await app.press('1');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2.5);
  // CGST = (12% of 90 + 5% of 180) / 2 = (10.80 + 9.00) / 2
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="9.90"]');
  // Tax Info: SGST 9.90
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="9.90"]');
  // Invoice = 270 taxable + 19.80 tax
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 289.80"]');
  await app.screenshot('TC_CSAL_045');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
  // Back to the grocery default
  await app.setSetting('Calculation Type in Sale #1 = Inclusive');
});
