// TC_GARM_060: Sale rate and MRP come from the variant, MRP stays per unit for qty above 1 (MB-37132)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, regression, rate, passed
// Preconditions:
//   - Data: QA_Shirt XL variant MRP 369
//   - Manual steps: select XL -> qty 3 -> F10 -> read MRP on the line
//   - KB: support:MB-37132 (MRP showed 123 = 369/3 when qty 3 in parameter-wise sale); jira:MBC-15347 / MBC-15371 (MRP picked item-wise, rate parameter-wise in garment setup - Done)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Line MRP 369 (not 123); rate = the variant's sale rate
// spec-hash: 4da3cd207e949a6d
import { test, expect } from '../../lib/fixtures';

test('Sale rate and MRP come from the variant, MRP stays per unit for qty above 1 (MB… → in QA Garment → open Sale Bill → pick QA_Shirt → save → Line MRP 369 (not 123); rate = the variant\'s sale rate', { tag: ['@TC_GARM_060', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_060', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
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
  // Variant White
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="White"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant White' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('3');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '3');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 3.00 rate 330.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"330.00")]]');
  // amount 990.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"990.00")]]');
  // Select the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Select the line' });
  await app.sleep(1.5);
  // Parameter Info: XL, Rate-A 330, MRP 369 (per unit), Qty 3.00
  await app.assertVisible('xpath=//side-screen[.//p[contains(.,"MRP")]][.//p[normalize-space()="369"]][.//p[normalize-space()="3.00"]][.//p[normalize-space()="330"]]');
  // MRP is not divided by qty (123)
  await app.assertNotVisible('xpath=//side-screen//p[normalize-space()="123"]');
  await app.screenshot('TC_GARM_060');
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
  });
});
