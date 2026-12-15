// TC_CPUR_026: Exclusive calculation - rate 100 x qty 1 at 12% GST gives line total 112
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, calculation, gst, passed
// Preconditions:
//   - Settings: Purchase Bill window -> Settings icon -> Calculation Type in Purchase = Exclusive (setting 130, default Exclusive)
//   - Data: QA_ item GST 12%, intra-state registered supplier
//   - Manual steps: Create purchase bill -> item qty 1 rate 100 -> view totals / GST summary
//   - KB: careportal:296572#0 (100 * 1 * 12% = 112), registry setting 130 (1-Inclusive, 2-Exclusive, default Exclusive)
//   - Data: registered intra-state supplier QA_Supplier_Reg
// Expected:
//   - Taxable value 100.00, GST 12.00 (CGST 6 + SGST 6), bill value 112.00
// spec-hash: 21cf0bc984314d64
import { test, expect } from '../../lib/fixtures';

test('Exclusive calculation - rate 100 x qty 1 at 12% GST gives line total 112 → in QA GST Mobile Trade → Taxable value 100.00, GST 12.00 (CGST 6 + SGST 6), bill value 112.00', { tag: ['@TC_CPUR_026', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_026', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade', { preconds: ['Calculation Type in Purchase = Exclusive'] });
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
  await app.press('M');
  await app.press('2');
  await app.press('6');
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
  await app.sleep(1.5);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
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
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // CGST 6% of 100
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // SGST 6% of 100
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Bill value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"112.00")]');
  await app.screenshot('TC_CPUR_026');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.sleep(3);
});
