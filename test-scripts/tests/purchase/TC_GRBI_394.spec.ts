// TC_GRBI_394: Grocery purchase bill asks item discount and bill discount in amount by default
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, settings, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Purchase Bill > Ask Item Discount on Billing-Purchase = Yes (4031), Ask Bill Discount in Amount-Purchase = Yes (4032) (grocery defaults)
//   - Manual steps: Purchase > Bill -> Create -> add an item -> check item discount cell and footer bill discount amount
//   - KB: registry settings 4031, 4032 (migrationXml businesstype 17 raw T^^^^^^)
// Expected:
//   - Item discount is asked on the purchase line; the bill discount can be entered as an amount
// Destructive: yes
// spec-hash: 9674ebd9f40e3156
import { test, expect } from '../../lib/fixtures';

test('Grocery purchase bill asks item discount and bill discount in amount by default → in QA GST Grocery → Item discount is asked on the purchase line; the bill discount can be…', { tag: ['@TC_GRBI_394', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_394', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Ask Item Discount on Billing-Purchase = Yes', 'Ask Bill Discount in Amount-Purchase = Yes'] });
  // Precondition: Ask Item Discount on Billing-Purchase = Yes
  await app.ensureSetting('Ask Item Discount on Billing-Purchase = Yes', { optionalEnv: true });
  // Precondition: Ask Bill Discount in Amount-Purchase = Yes
  await app.ensureSetting('Ask Bill Discount in Amount-Purchase = Yes', { optionalEnv: true });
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
  await app.press('R');
  await app.press('3');
  await app.press('9');
  await app.press('4');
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
  // Disc 5%
  await app.press('5');
  await app.press('Enter');
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Line value 950.00 after 5% item discount
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"950.00")]');
  // Net before bill discount
  await app.readValue('xpath=//input[starts-with(@id,"txtbillValue")]', 'v1');
  // Bill discount amount field
  await app.click('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]');
  await app.press('Control+A');
  await app.press('5');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // Bill discount taken as amount 50
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDiscountAmount")]', '50');
  // Invoice Value 1,008.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,008.00")]');
  await app.screenshot('TC_GRBI_394');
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
