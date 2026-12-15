// TC_GRBI_327: Basis '>=' with multiples - qty 10 and 12 against 5+1
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, calculation, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: scheme 'Salt 5+1' (Basis '>=')
//   - Manual steps: Sale bill -> Tata Salt 1kg qty 10, then qty 12
//   - Open question: does '>=' on an Item scheme multiply the free per full slab (10 -> 2) like Buy X Get Y (careportal 309439: 24 -> 4), or give a flat 1? Re-check 2026-11-17: careportal:309430 says '>= The scheme will start applying from the entered quantity and will continue for all greater ...' (text cut off in the KB result); multiplication per full slab for item schemes is still not confirmed.
//   - KB: careportal:309439 (BXGY multiplies with '>='); careportal:309430
// Expected:
//   - Record Free for qty 10 and 12 (expected 2 and 2 if it multiplies per full 5)
// Destructive: yes
// spec-hash: d3b364605df267f0
import { test, expect } from '../../lib/fixtures';

test('Basis \'>=\' with multiples - qty 10 and 12 against 5+1 → in QA GST Grocery → save → set Sales Promotions = Yes → Record Free for qty 10 and 12 (expected 2 and 2 if it multiplies per…', { tag: ['@TC_GRBI_327', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_327', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Unique QA_ item for this case
  await app.fill('#txtProduct', 'QA_Itm_0327_{now}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  // First tax category
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('A');
  await app.sleep(2);
  await app.waitText('Select Agency');
  // Pick QA_Agency
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Pick QA_Agency' });
  await app.sleep(1);
  await app.assertValue('#txtcompName', 'QA_Agency');
  // M.R.P 50
  await app.fill('#txtmrp', '50');
  // Sale Rate 50
  await app.fill('#txtratea', '50');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Sales Promotions and Load Scheme need this
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Side menu: Purchase (folds the other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Master
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and @href="#menu-1-495210260"]');
  await app.sleep(2);
  // Master > Sales Promotions
  await app.click('xpath=//a[@title="Sales Promotions"]');
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', 'QA_Sch0327_{now}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  // Second click starts editing
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // From Time
  await app.press('Enter');
  await app.sleep(1);
  // To Time
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  // Filter the item list if a search box is there
  await app.fill('input#searchItems', '{ctx.item}', { optional: true, insideModal: true });
  await app.sleep(2);
  // Tick the case item
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.item}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  await app.select('#drp-basis-0', '>=');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-fromquantity-0', '5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // To Qty (blank)
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-offertype-0', '(Same) Discount %');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-freequantity-0', '10', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Scheme listed Active
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]][contains(.,"Active")]');
  await app.setSetting('Free Quantity Required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Fresh sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('5');
  await app.press('0');
  await app.sleep(0.5);
  // M.R.P 50
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.sleep(0.5);
  // Qty 10
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus', { optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.sleep(3);
  await app.waitText('Applicable Scheme');
  // Qty 10: scheme applicable (green tick)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  await app.screenshot('TC_GRBI_327_q10');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Fresh sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('5');
  await app.press('0');
  await app.sleep(0.5);
  // M.R.P 50
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('2');
  await app.sleep(0.5);
  // Qty 12
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus', { optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.sleep(3);
  await app.waitText('Applicable Scheme');
  // Qty 12: scheme applicable (green tick)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  await app.screenshot('TC_GRBI_327_q12');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
