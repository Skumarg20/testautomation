// TC_GRBI_017: Zero purchase rate asks 'Do you want to continue with 0 Rate?'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, trade:billing, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > 'Indicate when enter rate 0 while billing' (CR 75) = Y (default T^^^^^^Y)
//   - Manual steps: Purchase > Bill -> Create -> item -> Qty 5 -> Rate 0 -> Enter through the discount column
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Rate: confirmation after Discount column); registry setting 75
// Expected:
//   - Confirmation 'Do you want to continue with 0 Rate?' appears after the discount column; No returns to Rate
// Destructive: yes
// spec-hash: 1e29c80807ac9db1
import { test, expect } from '../../lib/fixtures';

test('Zero purchase rate asks \'Do you want to continue with 0 Rate?\' → in QA GST Grocery → Confirmation \'Do you want to continue with 0 Rate?\' appears after the…', { tag: ['@TC_GRBI_017', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_017', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Indicate when enter rate 0 while billing = Y'] });
  // Precondition: Indicate when enter rate 0 while billing = Y
  await app.ensureSetting('Indicate when enter rate 0 while billing = Y', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('G');
  await app.press('0');
  await app.press('1');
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
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 0
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-salePurchaseRate-0', '0');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Discount column
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(2);
  await app.screenshot('TC_GRBI_017_confirm');
  // Confirmation about continuing with 0 rate
  await app.assertVisible('xpath=//ngb-modal-window[contains(translate(.,"RATE","rate")," 0 rate")]');
  // No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.sleep(1.5);
  // No returns the cursor to Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.screenshot('TC_GRBI_017');
  await app.cleanup(async () => {
    // Leave the unsaved bill
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
