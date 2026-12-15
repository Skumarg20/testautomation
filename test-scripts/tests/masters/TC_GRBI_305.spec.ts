// TC_GRBI_305: Item row without From Qty shows 'From quantity is required.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, negative, validation, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: Item - Free/Discount -> row: item, Basis '>=', From Qty blank, Unit, Offer Type Free Same Item, Free 1 -> Save
//   - KB: KBM 6.2 validation messages
// Expected:
//   - Warning 'From quantity is required.'
// Destructive: yes
// spec-hash: 1890de10d9c26b8c
import { test, expect } from '../../lib/fixtures';

test('Item row without From Qty shows \'From quantity is required.\' → in QA Grocery → set Sales Promotions = Yes → pick QA_Sch_305 → save → set Sales Promotions = No → Warning \'From quantity is required.\'', { tag: ['@TC_GRBI_305', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_305', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Needed for Master > Sales Promotions
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  // Open Master / Sales Promotions
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', 'QA_Sch_305');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  // Second click edits
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // From Time 12:00 am
  await app.press('Enter');
  await app.sleep(1);
  // To Time 11:59 pm
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  await app.fill('input#searchItems', 'QA_Item_GST12', { optional: true, insideModal: true });
  await app.sleep(2);
  // Tick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Basis >=
  await app.select('#drp-basis-0', '>=');
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-offertype-0', 'Free Same Item');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Offer value
  await app.fill('#txt-freequantity-0', '1', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Close next-line item window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Warning
  await app.assertText('From quantity is required.');
  // Not saved: still on Create Scheme
  await app.assertText('Create Scheme');
  await app.screenshot('TC_GRBI_305');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
  await app.waitText('Scheme Management', { optional: true });
  // Scheme not in the list
  await app.assertNoText('QA_Sch_305');
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Put back
    await app.setSetting('Sales Promotions = No');
  });
});
