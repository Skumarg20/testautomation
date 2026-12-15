// TC_GARM_085: Item merge in sale = Yes - the same item picked twice joins one line
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, settings, app_defect
// Preconditions:
//   - Settings: Item merge in sale = Yes (Garment default, CR 4342)
//   - Manual steps: line 1 QA_Shirt S/Black x1; then pick QA_Shirt again, M/Red x1
//   - Answered from KB: Garment/Multi Branch checklist - 'Item merge in sale & purchase' Yes = 'Want to merge item in single line' (onedrive Multi_Branch_Check_list.xlsx#1.4); live label 'Item merge in sale' select#ddl4342 No/Yes (crawl control-room.json)
//   - KB: registry:setting:4342; onedrive Multi_Branch_Check_list.xlsx#1.4; crawl control-room.json ddl4342
//   - Setting: Item merge in sale = Yes is set by the steps (QA Garment has No; put back at the end, always)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - QA_Shirt stays in a single line holding both variants (S/Black 1, M/Red 1); variant quantities and totals are correct
// Known issue: yes
// Destructive: yes
// spec-hash: 5ca43e2774db0b0c
import { test, expect } from '../../lib/fixtures';

test('Item merge in sale = Yes - the same item picked twice joins one line → in QA Garment → set Item merge in sale = Yes → QA_Shirt stays in a single line holding both variants (S/Black 1, M/R…', { tag: ['@TC_GARM_085', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_085', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Item merge in sale = Yes', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Item merge in sale = Yes
  await app.ensureSetting('Item merge in sale = Yes', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // QA Garment had No; put back at the end
  await app.setSetting('Item merge in sale = Yes');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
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
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Barcode cell of row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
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
  // Variant Red
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Red' });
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
  await app.press('Escape');
  await app.sleep(1.5);
  await app.screenshot('h85qty');
  // F10 commits
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 330.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"330.00")]]');
  // amount 660.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"660.00")]]');
  // no second QA_Shirt line
  await app.assertNotVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]');
  // Invoice Value 660.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"660.00")]');
  await app.screenshot('TC_GARM_085');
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
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Item merge in sale = No');
  });
});
