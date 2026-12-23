// TC_SALE_039: Modification + promotion
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-182 (Ajay row 182)
//   - Group: Stock effect
//   - Manual steps: Modify quantity on scheme bill
//   - Needs: any trade
//   - Settings: Sales Promotions = Yes (Control Room; No in this company - set by the first steps, put back to No by the last steps)
//   - Data: a QA_Sch039_* Item - Free/Discount scheme on QA_Item_Z067 (qty 5-100, 10%) created and deleted by the steps; QA_Item_Z067 with stock
// Expected:
//   - Modify qty below the slab: the scheme discount is recalculated (10% -> 0) and the stock follows the new qty
// Destructive: yes
// spec-hash: 0d080d3b26e4e9ac
import { test, expect } from '../../lib/fixtures';

test('Modification + promotion → in QA Computer Hardware → set Sales Promotions = Yes → save → set Sales Promotions = No → Modify qty below the slab: the scheme discount is recalculated (10%…', { tag: ['@TC_SALE_039', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_039', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sales Promotions = Yes'] });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(3);
  // Master > Sales Promotions and the Load Scheme button need this (No in this company; put back at the end)
  await app.setSetting('Sales Promotions = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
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
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme name, unique per run
  await app.fill('#txtSchemeName', 'QA_Sch039_{{batch_no}}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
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
  // Go to Grid (item list opens)
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  // Tick QA_Item_Z067
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_Z067"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Basis: <>
  await app.select('#drp-basis-0', '<>');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // From Qty 5
  await app.fill('#txt-fromquantity-0', '5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // To Qty 100
  await app.fill('#txt-toquantity-0', '100', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  // Offer (Same) Discount %
  await app.select('#drp-offertype-0', '(Same) Discount %');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Offer value 10
  await app.fill('#txt-freequantity-0', '10', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Close the item window that opens for the next line
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Scheme line as entered
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"][contains(normalize-space(.),"QA_Item_Z067")][contains(normalize-space(.),"5.000")][contains(normalize-space(.),"100.000")][contains(normalize-space(.),"10.000")]');
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // New scheme listed, Active
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]][contains(.,"Active")]');
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z067');
  // Filter the list to QA_Item_Z067
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z067');
  await app.sleep(2);
  // QA_Item_Z067 stock before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z067"]]//div[@col-id="Opening"]', 's0', { note: 'QA_Item_Z067 stock before' });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Let the bill settle
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Z067', { insideModal: true });
  await app.waitText('QA_Item_Z067');
  await app.sleep(1);
  // Pick QA_Item_Z067
  await app.press('Enter', { note: 'Pick QA_Item_Z067' });
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.sleep(0.5);
  // Qty 6
  await app.press('6');
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '6');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Free column (shown when Sales Promotions is on)
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // The scheme of this run is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]');
  // Apply the scheme (qty 6 is inside the 5-100 slab)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  // Disc 1 % = 10
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.000")]');
  // Invoice Value 270.000
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"270.000")]');
  // Remember the bill number
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'bn');
  // Save the bill
  await app.press('F10');
  // Print window after save = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  // A new empty bill opens with its party list
  await app.sleep(4, { note: 'A new empty bill opens with its party list' });
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z067');
  // Filter the list to QA_Item_Z067
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z067');
  await app.sleep(2);
  // Stock after the bill = before - 6
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z067"]]//div[@col-id="Opening"][number(normalize-space())=number("{ctx.s0-6}")]', { note: 'Stock after the bill = before - 6' });
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Edit (pencil) the bill just saved
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.sleep(5);
  // Saved bill opens with the scheme discount 10%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.000")]');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.sleep(0.5);
  // Qty 3
  await app.press('3');
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Free column (shown when Sales Promotions is on)
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Qty 3 is below the slab: the scheme discount is recalculated to 0
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"0.000") and not(contains(.,"10.000"))]');
  // Invoice Value 3 x 50 = 150
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"150.000")]');
  await app.screenshot('TC_SALE_039');
  // Save the modified bill
  await app.press('F10');
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z067');
  // Filter the list to QA_Item_Z067
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z067');
  await app.sleep(2);
  // Stock recalculated: before - 3
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z067"]]//div[@col-id="Opening"][number(normalize-space())=number("{ctx.s0-3}")]', { note: 'Stock recalculated: before - 3' });
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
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
    // Delete the scheme of this run
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//button[contains(@class,"del")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(2);
    // Scheme removed
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]');
    await app.press('Alt+H');
    await app.sleep(3);
    // Put Sales Promotions back to No (as found)
    await app.setSetting('Sales Promotions = No');
    await app.assertSetting('Sales Promotions = No');
  });
});
