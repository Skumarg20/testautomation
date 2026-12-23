// TC_GARM_081: Item scheme on a garment item applies to every variant row
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, scheme, app_defect
// Preconditions:
//   - Data: scheme type Item - Free/Discount on QA_Shirt, 5% discount
//   - Manual steps: sell S/Black x1 + M/Red x1
//   - Open question: SchemeParameterDiscount skips rows whose barcode is in NoBarcodeScheme - which barcodes are excluded for an item scheme? Re-check 2026-11-17: no KB source found (careportal:309430 describes item schemes in general, not variants)
//   - KB: Scheme.businesslogic.ts SchemeParameterDiscount :1564
//   - Data used by the steps: scheme QA_SchItem_{now} (Item - Free/Discount, QA_Shirt, 1-100 PCS, (Same) Discount % 5, today) created and deleted by the steps; Sales Promotions = Yes (QA Garment value, checked)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - 5% discount on both variant rows
// Known issue: yes
// Destructive: yes
// spec-hash: 6d6891b09e79877e
import { test, expect } from '../../lib/fixtures';

test('Item scheme on a garment item applies to every variant row → in QA Garment → pick QA_SchItem_ → save → open Sale Bill → pick QA_Shirt → 5% discount on both variant rows', { tag: ['@TC_GARM_081', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_081', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Precondition (QA Garment already Yes)
  await app.assertSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Sales Prom
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  // Open Master / Sales Promotions
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // No QA_SchItem_ scheme left from an earlier run
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][starts-with(normalize-space(),"QA_SchItem_")]]');
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme Type: Item - Free/Discount
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.sleep(1);
  // Selection Criteria: Item
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.sleep(1);
  // Scheme name, unique per run
  await app.fill('#txtSchemeName', 'QA_SchItem_{now}');
  // Applicability: From Date
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  // Second click starts editing
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // To Date today
  await app.fill('#txt-todate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // From Time 12:00 am
  await app.press('Enter');
  await app.sleep(1);
  // To Time 11:59 pm
  await app.press('Enter');
  await app.sleep(1);
  // Days: All
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  await app.sleep(1);
  await app.readValue('#txtSchemeName', 'sch');
  // Go To Grid (item list opens)
  await app.click('xpath=//button[contains(.,"Grid")]');
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  // Tick QA_Shirt
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Shirt"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Basis: <>
  await app.select('#drp-basis-0', '<>');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // From Qty 1
  await app.fill('#txt-fromquantity-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // To Qty 100
  await app.fill('#txt-toquantity-0', '100', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // Unit PCS
  await app.select('#drp-unit-0', 'PCS');
  await app.sleep(1);
  // Offer Type cell
  await app.dblclick('xpath=//div[@row-index="0"]//div[@col-id="offertype"]');
  await app.sleep(1.5);
  await app.sleep(1);
  // Offer (Same) Discount %
  await app.select('#drp-offertype-0', '(Same) Discount %');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Offer value 5
  await app.fill('#txt-freequantity-0', '5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Close the item window that opens for the next line
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Scheme line: QA_Shirt 1-100 PCS (Same) Discount % 5
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"QA_Shirt")][contains(.,"(Same) Discount %")][contains(.,"5.00")]');
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  await app.sleep(3);
  // Scheme listed, Active
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]][contains(.,"Active")]');
  await app.press('Alt+h');
  await app.sleep(2);
  // Reload so the bill reads the new scheme
  await app.reload();
  await app.sleep(15);
  await app.press('Alt+h');
  await app.sleep(3);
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
  // Variant 11110006
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110006")]', { insideModal: true, note: 'Variant 11110006' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Variant 11110005
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110005")]', { insideModal: true, note: 'Variant 11110005' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-1:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-1', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 330.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"330.00")]]');
  // amount 660.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"660.00")]]');
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(.),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  await app.screenshot('TC_GARM_081');
  // Our QA_Shirt item scheme is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_SchItem_")]');
  // Apply it (green tick)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_SchItem_")]//div[@col-id="Action" or @col-id="action"]//*[self::button or self::span or self::i][1]', { insideModal: true });
  await app.sleep(3);
  // Disc 1 % 5.00 on the QA_Shirt line (both variant rows)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="discount1" and contains(.,"5.00")]]', { note: 'Disc 1 % 5.00 on the QA_Shirt line (both variant rows)' });
  // Invoice Value 627.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"627.00")]');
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
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(3);
    // Precondition (QA Garment already Yes)
    await app.assertSetting('Sales Promotions = Yes');
    await app.press('Alt+h');
    await app.sleep(3);
    // Mouse over the side menu
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    // Menu search: Sales Prom
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
    await app.sleep(2);
    // Open Master / Sales Promotions
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
    await app.waitText('Scheme Management');
    await app.sleep(2);
    // Clean-up: delete our scheme
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//button[contains(@class,"del")]');
    await app.sleep(2);
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // Scheme deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
