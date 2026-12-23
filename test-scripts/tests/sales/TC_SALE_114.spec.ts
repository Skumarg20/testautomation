// TC_SALE_114: If the scheme is applicable on any product check if it is working fine (Item, Bill Value , Combo Offer , Buy X and Get Y, Rate Wise, No...
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-023 (Sale checklist row 23)
//   - Group: Discount and scheme
//   - Scenario: If the scheme is applicable on any product check if it is working fine (Item, Bill Value , Combo Offer , Buy X and Get Y, Rate Wise, No Scheme) under all these conditions
//   - Needs: any trade
//   - Settings: Sales Promotions = Yes (Control Room; No in this company - set by the first steps, put back to No by the steps)
//   - Data: a QA_Sch114_* Item - Free/Discount scheme on QA_Item_Z067 (qty 5-100, 10%) created and deleted by the steps
//   - Scope: verified for the Item scheme type only
// Expected:
//   - Item - Free/Discount scheme: when the billed qty meets the slab, the scheme is applied by itself (Disc 1 % 10, bill 270.000 for 6 x 50); Load Scheme shows it with the green tick
// Known issue: yes
// Destructive: yes
// spec-hash: 304a36e4dc4df6e0
import { test, expect } from '../../lib/fixtures';

test('If the scheme is applicable on any product check if it is working fine (Item, B… → in QA Computer Hardware → Item - Free/Discount scheme: when the billed qty meets the slab, the…', { tag: ['@TC_SALE_114', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_114', verifiedOn: '2026-11-19', createsData: true });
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
  await app.fill('#txtSchemeName', 'QA_Sch114_{{batch_no}}');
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
  // Remember the bill number
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'bn');
  await app.screenshot('TC_SALE_114_bill');
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // The scheme of this run is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]');
  // Load Scheme: the scheme is applicable to this bill (green tick) - the slab is met
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(1);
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
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  await app.waitText('{ctx.bn}');
  await app.screenshot('TC_SALE_114');
  // Expected (careportal:309430): the Item scheme applies by itself when the slab is met, so the saved bill is 6 x 50 - 10% = 270.000 (app saves 300.000)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="totaliteminvoice" and contains(.,"270.000")]');
  await app.press('Alt+H');
  await app.sleep(3);
});
