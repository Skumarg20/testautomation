// TC_GRBI_299: Offer Type dropdown lists Free Same Item, Free Diff Item, Same/Diff Discount % and Discounted Amount
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: F2 -> Item - Free/Discount -> Go To Grid -> open Offer Type on a row
//   - KB: lookup-values.md 1256 OfferType (40203-40208); KBM 6.2
// Expected:
//   - Offer Type lists Free Same Item, Free Diff Item, (Same) Discount %, (Same) Discounted Amount, (Diff) Discount %, (Diff) Discounted Amount
// Destructive: yes
// spec-hash: 9b5e8a2565b38d13
import { test, expect } from '../../lib/fixtures';

test('Offer Type dropdown lists Free Same Item, Free Diff Item, Same/Diff Discount %… → in QA Grocery → set Sales Promotions = Yes → Offer Type lists Free Same Item, Free Diff Item, (Same) Discount %, (…', { tag: ['@TC_GRBI_299', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_299', createsData: false });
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
  await app.fill('#txtSchemeName', 'QA_Sch_299');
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
  // Offer Type options
  await app.assertOptions('#drp-offertype-0', 'Free Same Item | Free Diff Item | (Same) Discount % | (Same) Discounted Amount | (Diff) Discount % | (Diff) Discounted Amount');
  await app.screenshot('TC_GRBI_299');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Put back
    await app.setSetting('Sales Promotions = No');
  });
});
