// TC_GRBI_309: Free Same Item offer without free quantity shows 'Free quantity is required.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, negative, validation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Item - Free/Discount -> row: 'Parle-G 100g', Basis '>=', From 5, Unit PCS, Offer Type Free Same Item, Offer Value blank -> Save
//   - KB: KBM 6.2 validation messages
// Expected:
//   - Warning 'Free quantity is required.'
// Destructive: yes
// spec-hash: afa5795752abbf52
import { test, expect } from '../../lib/fixtures';

test('Free Same Item offer without free quantity shows \'Free quantity is required.\' → in QA GST Grocery → set Sales Promotions = Yes → pick QA_Sch309_ → save → Warning \'Free quantity is required.\'', { tag: ['@TC_GRBI_309', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_309', createsData: true });
  await app.useCompany('QA GST Grocery');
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
  await app.fill('#txtSchemeName', 'QA_Sch309_{{batch_no}}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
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
  // (YAML value, not used by click: Go to Grid (item list opens))
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.waitText('Scheme Item-Wise');
  // (YAML value, not used by click: Tick QA_Item_GST12)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(1);
  // Basis >=
  await app.select('#drp-basis-0', '>=');
  await app.press('Enter');
  await app.press('Control+a');
  // From 5
  await app.fill('#txt-fromquantity-0', '5', { insideModal: true });
  await app.press('Enter');
  // To Qty blank
  await app.press('Enter', { optional: true });
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  // Offer Type Free Same Item (label from the case)
  await app.select('#drp-offertype-0', 'Free Same Item');
  await app.press('Enter');
  // Close the item window for the next line
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  // Save with Free blank
  await app.press('F10');
  // Warning
  await app.waitText('Free quantity is required.');
  // (YAML value, not used by assert_visible: Still on Create Scheme)
  await app.assertVisible('#txtSchemeName');
  await app.screenshot('TC_GRBI_309');
  await app.cleanup(async () => {
    // (YAML value, not used by click: Close without saving)
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(3);
    await app.hover('#lft-dropdown');
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
    await app.waitText('Scheme Management');
    // (YAML value, not used by assert_not_visible: Scheme not in the list)
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]');
    await app.press('Alt+h');
  });
});
