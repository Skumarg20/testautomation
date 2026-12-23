// TC_GRBI_024: CGST/SGST on purchase for a local supplier computed after discount (worked example)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, gst, calculation, passed
// Preconditions:
//   - Settings: Calculation Type in Purchase = Exclusive
//   - Data: supplier in the company's state; item with GST 18% (CGST 9, SGST 9)
//   - Manual steps: Purchase > Bill -> Create -> item -> Qty 10 -> Rate 100 -> Disc 50.00 -> look at Tax Info on the row and on a blank row
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Tax Info: visible for local party; CGST = ((Rate*Qty)-Discount)*CGST%/100; filled row shows item values, blank row shows totals)
//   - Data: local registered supplier QA_Supplier_Reg (GSTIN 09AAACQ1234A1Z2); QA_Item_GST18 (GST 18%)
// Expected:
//   - CGST = (1000 - 50) x 9 / 100 = 85.50 and SGST = 85.50; IGST not shown
//   - On a blank row Tax Info shows the totals of all items
//   - Invoice Value = 950.00 + 171.00 = 1121.00 (before round off)
// spec-hash: 5fa97bdfd0eeaad7
import { test, expect } from '../../lib/fixtures';

test('CGST/SGST on purchase for a local supplier computed after discount (worked exam… → in QA GST Grocery → CGST = (1000 - 50) x 9 / 100 = 85.50 and SGST = 85.50; IGST not shown', { tag: ['@TC_GRBI_024', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_024', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Calculation Type in Purchase = Exclusive'] });
  // Precondition: Calculation Type in Purchase = Exclusive
  await app.ensureSetting('Calculation Type in Purchase = Exclusive', { optionalEnv: true });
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
  await app.press('G');
  await app.press('2');
  await app.press('4');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST18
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
  await app.press('8');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST18"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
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
  await app.press('Control+A');
  // Disc 5%
  await app.press('5');
  // Disc %
  await app.press('Enter');
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // CGST 9% of (1000 - 50) = 85.50
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="85.50"]');
  // Tax Info: SGST 85.50
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="85.50"]');
  // No IGST for a local supplier
  await app.assertNotVisible('xpath=//div[normalize-space()="IGST"]');
  await app.assertText('Total Item Disc.');
  // Invoice Value 950 + 171 = 1,121.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,121.00")]');
  await app.screenshot('TC_GRBI_024');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
