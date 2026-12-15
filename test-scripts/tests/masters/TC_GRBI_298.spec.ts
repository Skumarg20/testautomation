// TC_GRBI_298: Basis dropdown in the item grid offers <>, >= and =
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: F2 -> Scheme Type = Item - Free/Discount, Criteria Item -> fill applicability -> Go To Grid (F10) -> open Basis on a row
//   - KB: KBM 6.2 (Basis Lookup 1255: 1 '<>', 2 '>=', 3 '='); registry lookuptype 1255
// Expected:
//   - Basis offers exactly '<>' (range From-To), '>=' and '='
// Destructive: yes
// spec-hash: 8e5e5c22e5c3801b
import { test, expect } from '../../lib/fixtures';

test('Basis dropdown in the item grid offers <>, >= and = → in QA Grocery → set Sales Promotions = Yes → pick QA_Sch298 → pick QA_Item_GST12 → Basis offers exactly \'<>\' (range From-To), \'>=\' and \'=\'', { tag: ['@TC_GRBI_298', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_298', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Sales Promotions needs this (runner restores)
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', 'QA_Sch298');
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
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
  await app.fill('xpath=//ngb-modal-window//input[@type="text"][1]', 'QA_Item_GST12', { optional: true, insideModal: true });
  await app.sleep(2);
  // Tick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Item_GST12"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Basis offers <>, >=, =
  await app.assertOptions('#drp-basis-0', '<> | >= | =');
  await app.screenshot('TC_GRBI_298');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
