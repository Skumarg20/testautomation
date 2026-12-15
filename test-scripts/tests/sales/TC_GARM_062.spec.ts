// TC_GARM_062: Sale rate edited in the qty window is used for that variant only
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, rate, passed
// Preconditions:
//   - Settings: 'Allow to modify Rate and Discount in Sale' = Allow
//   - Manual steps: S/Black qty 1 Sale Rate 450 (list 500); M/Red qty 1 keeps 600 -> F10
//   - KB: 09 G7 (rate = amount sum / qty); careportal:307766#8 (user enters Sale Rate as per requirement)
//   - Steps set 'Allow to modify Rate and Discount in Sale' = Allow and put back Not Allow at the end
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Black/S at the edited 270.00 and Red/M at its own 360.00: amount 630.00, line rate 315.000 (= 630 / 2)
// Destructive: yes
// spec-hash: 05db08ccd0d12b7b
import { test, expect } from '../../lib/fixtures';

test('Sale rate edited in the qty window is used for that variant only → in QA Garment → Black/S at the edited 270.00 and Red/M at its own 360.00: amount 630…', { tag: ['@TC_GARM_062', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_062', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Allow to modify Rate and Discount in Sale = Allow'] });
  // Precondition: Allow to modify Rate and Discount in Sale = Allow
  await app.ensureSetting('Allow to modify Rate and Discount in Sale = Allow', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Precondition (was Not Allow; put back at the end)
  await app.setSetting('Allow to modify Rate and Discount in Sale = Allow');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Variant Black
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Black' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Variant Red
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Red' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-1:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-1', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list
  await app.press('Escape', { note: 'Close the variant list' });
  await app.sleep(1.5);
  // Black/S MRP cell
  await app.click('xpath=(//ngb-modal-window)[1]//div[@row-index="0"]//div[@col-id="mrp"]', { insideModal: true });
  // Enter moves to Sale Rate
  await app.press('Enter');
  await app.sleep(0.8);
  await app.assertVisible('#txt-saleRate-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.press('7');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-saleRate-0', '270');
  await app.press('Enter');
  await app.sleep(1.5);
  // Black/S at 270.00 (list 300)
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="saleRate" and contains(.,"270.00")]][.//div[@col-id="amount" and contains(.,"270.00")]]');
  // Red/M keeps its 360.00
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]][.//div[@col-id="saleRate" and contains(.,"360.00")]][.//div[@col-id="amount" and contains(.,"360.00")]]');
  // F10 commits
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 315.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"315.00")]]');
  // amount 630.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"630.00")]]');
  // Invoice Value 630.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"630.00")]');
  await app.screenshot('TC_GARM_062');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Allow to modify Rate and Discount in Sale = Not Allow');
  });
});
