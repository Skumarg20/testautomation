// TC_GRBI_295: Buy X Get Y Free offers only Company, Salt, Category and Tax Category as Selection Criteria
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, passed
// Preconditions:
//   - Manual steps: Master > Sales Promotions -> F2 -> Scheme Type = Buy X Get Y Free -> open Selection Criteria
//   - KB: KBM 6.2 OnSchemeTypeChange :225-268 (type 5 -> criteria 2,3,4,6); Lookup 1254 (1 Item, 2 Company, 3 Salt, 4 Category, 6 Tax Category, 7 Barcode, 8 Sr. No.)
//   - Settings: Sales Promotions = Yes for the case (the steps set it and put it back to No)
// Expected:
//   - Selection Criteria lists Company, Salt, Category, Tax Category; Item, Barcode and Sr. No. are not offered
// Destructive: yes
// spec-hash: a07ae6bafbc27d83
import { test, expect } from '../../lib/fixtures';

test('Buy X Get Y Free offers only Company, Salt, Category and Tax Category as Select… → in QA GST Billing General → Selection Criteria lists Company, Salt, Category, Tax Category; Item…', { tag: ['@TC_GRBI_295', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_295', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Sales Promotions = Yes for the case'] });
  // Precondition: Sales Promotions = Yes for the case
  await app.ensureSetting('Sales Promotions = Yes for the case', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Master > Sales Promotions needs this (No in this company; put back at the end)
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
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
  // Scheme Type = Buy X Get Y Free
  await app.select('#ddlSchemeType', 'Buy X Get Y Free');
  await app.sleep(2);
  // Selection Criteria offers Company, Salt, Category, Tax Category
  await app.assertOptions('#ddlSelectionCriteria', 'Company | Salt | Category | Tax Category');
  // Item, Barcode and Sr. No. are not offered
  await app.assertVisible('xpath=//select[@id="ddlSelectionCriteria"][not(option[normalize-space()="Item"])][not(option[normalize-space()="Barcode"])][not(option[starts-with(normalize-space(),"Sr")])]');
  await app.screenshot('TC_GRBI_295');
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Sales Promotions = No');
  });
});
