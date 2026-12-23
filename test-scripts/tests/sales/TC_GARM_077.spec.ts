// TC_GARM_077: Discount parameter wise = No - discount is entered on the line, not per variant
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, discount, settings, unverified, passed
// Preconditions:
//   - Settings: Discount parameter wise = No (backup/restore)
//   - Open question: KB names the setting but not its screen effect. Re-check 2026-11-17: still no screen effect found (Multi_Branch_Check_list.xlsx#1.4 only says 'Parameter wise discount: Yes - depend on user'; jira:MBC-13999 HOLD reports agency-wise discount not applied with parameter discount disabled); live select#ddl4339 No/Yes
//   - KB: registry:setting:4339
//   - Steps set 'Discount parameter wise' = No and put back Yes at the end
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - With Discount parameter wise = No the qty window has no Disc % column; the line's Disc 1.% column in the bill grid stays
// Destructive: yes
// spec-hash: cd5c18289acd7db7
import { test, expect } from '../../lib/fixtures';

test('Discount parameter wise = No - discount is entered on the line, not per variant → in QA Garment → With Discount parameter wise = No the qty window has no Disc % column…', { tag: ['@TC_GARM_077', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_077', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Discount parameter wise = No'] });
  // Precondition: Discount parameter wise = No
  await app.ensureSetting('Discount parameter wise = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // was Yes; put back at the end
  await app.setSetting('Discount parameter wise = No');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Close this first bill (it may still use the old setting)
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Close the variant list
  await app.press('Escape', { note: 'Close the variant list' });
  await app.sleep(1.5);
  await app.screenshot('TC_GARM_077_qty');
  // No Disc % column in the qty window
  await app.assertNotVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Disc %"]');
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 1.00 rate 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // amount 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"300.00")]]');
  // Grid Disc 1.% column on the line
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Disc 1.%"]');
  await app.screenshot('TC_GARM_077');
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
    await app.setSetting('Discount parameter wise = Yes');
  });
});
