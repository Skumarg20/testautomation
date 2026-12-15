// TC_GRBI_313: Buy X Get Y Free row without No of Item shows 'No of item required.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, negative, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Scheme Type Buy X Get Y Free, Criteria Company -> select a company -> leave No of Item blank, Free Qty 1 -> Save
//   - KB: KBM 6.2 validation messages ('No of item required.' (type 5))
// Expected:
//   - Warning 'No of item required.'
// Destructive: yes
// spec-hash: 925ec5997fc72234
import { test, expect } from '../../lib/fixtures';

test('Buy X Get Y Free row without No of Item shows \'No of item required.\' → in QA Grocery → set Sales Promotions = Yes → pick QA_Sch313_ → save → Warning \'No of item required.\'', { tag: ['@TC_GRBI_313', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_313', createsData: true });
  await app.useCompany('QA Grocery');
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
  await app.fill('#txtSchemeName', 'QA_Sch313_{{batch_no}}');
  // Scheme Type = Buy X Get Y Free
  await app.select('#ddlSchemeType', 'Buy X Get Y Free');
  await app.sleep(2);
  // Selection Criteria = Company
  await app.select('#ddlSelectionCriteria', 'Company');
  await app.sleep(1);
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
  // (YAML value, not used by click: Go to Grid (company list opens))
  await app.click('xpath=//button[normalize-space()="Go to Grid"]');
  await app.sleep(3);
  // (YAML value, not used by click: Tick the first company)
  await app.click('xpath=(//ngb-modal-window//div[@role="row"]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")])[1]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  // Free Qty 1; No of Item left blank
  await app.fill('#txt-freequantity-0', '1', { insideModal: true });
  await app.press('Enter');
  // Save
  await app.press('F10');
  // Warning
  await app.waitText('No of item required.');
  // (YAML value, not used by assert_visible: Still on Create Scheme: not saved)
  await app.assertVisible('#txtSchemeName');
  await app.screenshot('TC_GRBI_313');
  await app.cleanup(async () => {
    // (YAML value, not used by click: Close without saving)
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(3);
  });
});
