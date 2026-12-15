// TC_GRBI_332: Item scheme (Same) Discounted Amount is shown as an equivalent discount %
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: scheme 'Ghee Rs10 off' (Item 'Amul Ghee 1L' rate 130.00, Basis '>=', From 1, (Same) Discounted Amount 10)
//   - Manual steps: Sale bill -> Amul Ghee 1L qty 1
//   - Answered from KB: the (Same) Discounted Amount is converted into a percentage of the item value in the bill and shown in Disc 1 %: 'created with a value of Rs. 50 ... 50 / 650 x 100 = 7.69% (where 650 is the item value in this bill)' (careportal:309430#5)
//   - KB: careportal:309430 ('a 7.69% discount is automatically picked... because the (Same) Discounted Amount option'), careportal:309430#5
// Expected:
//   - Disc 1 % shows 7.69% (10 / 130 x 100, 130 = item value in the bill) and amount 120.00
// Destructive: yes
// spec-hash: ad236cf8878e9f2a
import { test, expect } from '../../lib/fixtures';

test('Item scheme (Same) Discounted Amount is shown as an equivalent discount % → in QA Grocery → save → set Sales Promotions = Yes → Disc 1 % shows 7.69% (10 / 130 x 100, 130 = item value in the bill) a…', { tag: ['@TC_GRBI_332', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_332', createsData: true });
  await app.useCompany('QA Grocery');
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
  await app.fill('#txtProduct', 'QA_Itm_332_{now}');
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
  // M.R.P 130
  await app.fill('#txtmrp', '130');
  // Sale Rate 130
  await app.fill('#txtratea', '130');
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
  await app.fill('#txtSchemeName', 'QA_Sch332_{now}');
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
  await app.fill('#txt-fromquantity-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // To Qty (blank)
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-offertype-0', '(Same) Discounted Amount');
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
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh sale bill (uses the new settings)
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Type the case item
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('1');
  await app.press('3');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Line done
  await app.assertVisible('#txt-itemLinkID-1');
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // Scheme of this run listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]');
  // Green tick (Apply) on the scheme
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  // Apply
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  // Disc 1 % = 10/130 x 100 = 7.69
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"7.69")]');
  // Amount 120.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"120.00")]');
  await app.screenshot('TC_GRBI_332');
  // Close the bill without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  });
});
