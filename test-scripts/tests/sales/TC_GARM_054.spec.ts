// TC_GARM_054: Enter on an empty Barcode cell opens 'Select Item'; Enter on the item opens the variant list
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, keyboard, positive, passed
// Preconditions:
//   - Data: QA_Shirt with stock in S/Black and M/Red
//   - Manual steps: Barcode cell empty -> Enter -> search QA_Shirt -> Enter
//   - KB: scenarios/sales-invoice.md LIVE (Select Item #searchItems; variant list columns Barcode / Design / Color / Size / Quantity / MRP / Sale Rate); careportal:307766#8
//   - Data: restock purchase QA-SH3 (QA_Supplier, 2026-11-20) added 10 pcs of each variant; its rows were saved without a barcode
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Variant list shows one row per variant with its barcode, Design, Color, Size, available qty, MRP and Sale Rate
// spec-hash: b91c72062c0bfcc3
import { test, expect } from '../../lib/fixtures';

test('Enter on an empty Barcode cell opens \'Select Item\'; Enter on the item opens the… → in QA Garment → open Sale Bill → Variant list shows one row per variant with its barcode, Design, Colo…', { tag: ['@TC_GARM_054', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_054', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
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
  // Variant list column Barcode
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Barcode"]', { note: 'Variant list column Barcode' });
  // Variant list column Design
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Design"]', { note: 'Variant list column Design' });
  // Variant list column Color
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Color"]', { note: 'Variant list column Color' });
  // Variant list column Size
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Size"]', { note: 'Variant list column Size' });
  // Variant list column Quantity
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Quantity"]', { note: 'Variant list column Quantity' });
  // Variant list column MRP
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="MRP"]', { note: 'Variant list column MRP' });
  // Variant list column Sale Rate
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Sale Rate"]', { note: 'Variant list column Sale Rate' });
  // A row Black/S with its barcode, a quantity, MRP 350.00, Sale Rate 300.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"1111")]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="paramPredefineConfigLinkid3text" and normalize-space()="S"]][.//div[@col-id="balanceQty" and contains(.,".00")]][.//div[@col-id="mrp" and contains(.,"350.00")]][.//div[@col-id="saleRate" and contains(.,"300.00")]]');
  // A row Red/M with its barcode, a quantity, MRP 399.00, Sale Rate 360.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"1111")]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]][.//div[@col-id="paramPredefineConfigLinkid3text" and normalize-space()="M"]][.//div[@col-id="balanceQty" and contains(.,".00")]][.//div[@col-id="mrp" and contains(.,"399.00")]][.//div[@col-id="saleRate" and contains(.,"360.00")]]');
  // A row Blue/L with its barcode, a quantity, MRP 450.00, Sale Rate 400.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"1111")]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Blue"]][.//div[@col-id="paramPredefineConfigLinkid3text" and normalize-space()="L"]][.//div[@col-id="balanceQty" and contains(.,".00")]][.//div[@col-id="mrp" and contains(.,"450.00")]][.//div[@col-id="saleRate" and contains(.,"400.00")]]');
  // A row White/XL with its barcode, a quantity, MRP 369.00, Sale Rate 330.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"1111")]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="White"]][.//div[@col-id="paramPredefineConfigLinkid3text" and normalize-space()="XL"]][.//div[@col-id="balanceQty" and contains(.,".00")]][.//div[@col-id="mrp" and contains(.,"369.00")]][.//div[@col-id="saleRate" and contains(.,"330.00")]]');
  await app.assertText('Available Qty');
  await app.screenshot('TC_GARM_054');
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
