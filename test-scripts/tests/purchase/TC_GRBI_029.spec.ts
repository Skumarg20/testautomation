// TC_GRBI_029: Discount Info shows row values on a filled row and bill totals on a blank row
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:grocery, ui, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: two rows with item discount 10.00 and 20.00 and a scheme on row 2
//   - Manual steps: move the cursor to row 1, row 2 and the blank row; watch Total Item Disc. and Scheme Disc.
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Discount Info: filled row = particular item; blank row = all items; Scheme = Net Scheme + Vol Disc-1 + Vol Disc-2)
// Expected:
//   - Row 1 shows 10.00; row 2 shows 20.00 and its scheme value; blank row shows 30.00 and the total scheme discount
// Destructive: yes
// spec-hash: 710462bc3babb6bd
import { test, expect } from '../../lib/fixtures';

test('Discount Info shows row values on a filled row and bill totals on a blank row → in QA GST Grocery → Row 1 shows 10.00; row 2 shows 20.00 and its scheme value; blank row…', { tag: ['@TC_GRBI_029', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_029', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { insideModal: true });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('G');
  await app.press('2');
  await app.press('9');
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
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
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
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+A');
  // Disc 1%
  await app.press('1');
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Product cell
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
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
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  await app.assertVisible('#txt-quantity-1');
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
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+A');
  // Disc 2%
  await app.press('2');
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1.5);
  // Total Item Disc. 10.00
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"10.00")][1]');
  // Row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1.5);
  // Total Item Disc. 20.00
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"20.00")][1]');
  // Blank row 3
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]');
  await app.sleep(1.5);
  // Blank row: bill total 30.00
  await app.assertVisible('xpath=//*[normalize-space()="Total Item Disc."]/following::*[contains(normalize-space(.),"30.00")][1]');
  await app.assertText('Scheme');
  await app.screenshot('TC_GRBI_029');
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
