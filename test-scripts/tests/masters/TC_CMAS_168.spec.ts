// TC_CMAS_168: Combo Offer scheme applied with Load Scheme shows 'Scheme Free Item Applied!'
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, positive, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Sales Promotions -> F2 -> 'Combo Offer - Free/Discount' -> combo items -> save; sale bill with the combo items -> Load Scheme
//   - KB: careportal:309436
// Expected:
//   - 'Scheme Free Item Applied!'; free quantity or discount added to the bill
// Destructive: yes
// spec-hash: 68a4c3ba4118ae86
import { test, expect } from '../../lib/fixtures';

test('Combo Offer scheme applied with Load Scheme shows \'Scheme Free Item Applied!\' → in QA GST Billing General → \'Scheme Free Item Applied!\'; free quantity or discount added to the b…', { tag: ['@TC_CMAS_168', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_168', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  // Master > Sales Promotions needs this (restored after the run)
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Sales Prom
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  // (YAML value, not used by click: Open Master / Sales Promotions)
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme name
  await app.fill('#txtSchemeName', 'QA_Combo168_{{batch_no}}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Combo Offer - Free/Discount');
  await app.sleep(2);
  await app.select('#ddlSelectionCriteria', 'Item');
  // (YAML value, not used by click: Applicability: From Date)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  // (YAML value, not used by click: Second click starts editing)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  // To Date today
  await app.fill('#txt-todate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  // From Time 12:00 am
  await app.press('Enter');
  // To Time 11:59 pm
  await app.press('Enter');
  // Days: All
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  // (YAML value, not used by click: Go to Grid)
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  // (YAML value, not used by click: Tick QA_Item_GST12)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  // (YAML value, not used by click: Tick QA_Item_GST5)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST5"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Offer: free item (label guessed)
  await app.select('#drp-offertype-0', 'Free Item', { optional: true });
  await app.press('Enter');
  // Free qty 1
  await app.fill('#txt-freequantity-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  // (YAML value, not used by assert_visible: Scheme listed)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]');
  await app.press('Alt+h');
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  // (YAML value, not used by click: Party QA_Party_Debtor)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // (YAML value, not used by assert_visible: Item is the first row)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Take the batch / MRP lot if that window opened
  await app.press('Enter', { optional: true, note: 'Take the batch / MRP lot if that window opened' });
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  // (YAML value, not used by assert_visible: Item is the first row)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Take the batch / MRP lot if that window opened
  await app.press('Enter', { optional: true, note: 'Take the batch / MRP lot if that window opened' });
  await app.assertVisible('#txt-quantity-1');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // (YAML value, not used by click: Load Scheme)
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  // (YAML value, not used by click: Apply the scheme)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.waitText('Scheme Free Item Applied!');
  await app.screenshot('TC_CMAS_168');
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.hover('#lft-dropdown');
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
    await app.waitText('Scheme Management');
    // (YAML value, not used by click: Delete the scheme)
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//button[contains(@class,"del")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
  });
});
