// TC_GARM_058: Sale variant window columns are Qty, Free, MRP, Sale Rate, P.Rate, Disc %, Amount
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:garment, sales, ui, passed
// Preconditions:
//   - Manual steps: open the sale variant window for QA_Shirt
//   - KB: system-kb transaction.md InverntoryTransaction part-38 (SaleParameterInvetoryComponents grid columns); PWI_Phase1_v1.5.docx#3.1 (Size, Color, Design, Quantity, MRP, Sale Rate, P.Rate, Amount; Search here.. box)
//   - Setting: bill Settings > Advance Setting > Free Quantity Required in Sale = No (checked by the steps)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - Qty window columns Design / Color / Size / Qty / MRP / Sale Rate / Disc % / Barcode / Amount (Free only when Free Quantity Required in Sale = Yes; P.Rate not shown in this company); the variant list has the Search here.. box
// spec-hash: dc45bc09883ba761
import { test, expect } from '../../lib/fixtures';

test('Sale variant window columns are Qty, Free, MRP, Sale Rate, P.Rate, Disc %, Amou… → in QA Garment → open Sale Bill → Qty window columns Design / Color / Size / Qty / MRP / Sale Rate / Di…', { tag: ['@TC_GARM_058', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_058', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Free Quantity Required in Sale = No'] });
  // Precondition: Free Quantity Required in Sale = No
  await app.ensureSetting('Free Quantity Required in Sale = No', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = No (the variant window shows Free only when Yes)
  await app.assertValue('#freeQtyConditionOnSale', 'No', { note: 'Free Quantity Required in Sale = No (the variant window shows Free only when Yes)' });
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(2);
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
  // Search here.. box in the variant list
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', { note: 'Search here.. box in the variant list' });
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true });
  // Open the sale variant (qty) window
  await app.press('Enter', { note: 'Open the sale variant (qty) window' });
  await app.sleep(2);
  // Qty window column Design
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Design"]');
  // Qty window column Color
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Color"]');
  // Qty window column Size
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Size"]');
  // Qty window column Qty
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Qty"]');
  // Qty window column MRP
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="MRP"]');
  // Qty window column Sale Rate
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Sale Rate"]');
  // Qty window column Disc %
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Disc %"]');
  // Qty window column Amount
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Amount"]');
  // No Free column: Free Quantity Required in Sale = No
  await app.assertNotVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Free"]');
  await app.screenshot('TC_GARM_058');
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
