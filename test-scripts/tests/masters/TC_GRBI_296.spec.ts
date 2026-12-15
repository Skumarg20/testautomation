// TC_GRBI_296: Combo Offer and Rate Wise offer only Item as Selection Criteria
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: F2 on Sales Promotions -> Scheme Type = Combo Offer - Free/Discount -> open Selection Criteria; repeat with Rate Wise
//   - KB: KBM 6.2 OnSchemeTypeChange (types 4 and 6 -> 1 only)
// Expected:
//   - Only 'Item' is offered in Selection Criteria for both scheme types
// Destructive: yes
// spec-hash: 5090b3f8a7e3974a
import { test, expect } from '../../lib/fixtures';

test('Combo Offer and Rate Wise offer only Item as Selection Criteria → in QA Grocery → set Sales Promotions = Yes → Only \'Item\' is offered in Selection Criteria for both scheme types', { tag: ['@TC_GRBI_296', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_296', createsData: false });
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
  // Scheme Type = Combo Offer
  await app.select('#ddlSchemeType', 'Combo Offer - Free/Discount');
  await app.sleep(2);
  await app.assertOptions('#ddlSelectionCriteria', 'Item');
  // (YAML value, not used by assert_visible: Only Item offered)
  await app.assertVisible('xpath=//select[@id="ddlSelectionCriteria"][not(option[normalize-space()="Company"])][not(option[normalize-space()="Salt"])][not(option[normalize-space()="Category"])][not(option[normalize-space()="Tax Category"])]');
  // Scheme Type = Rate Wise
  await app.select('#ddlSchemeType', 'Rate Wise');
  await app.sleep(2);
  await app.assertOptions('#ddlSelectionCriteria', 'Item');
  // (YAML value, not used by assert_visible: Only Item offered)
  await app.assertVisible('xpath=//select[@id="ddlSelectionCriteria"][not(option[normalize-space()="Company"])][not(option[normalize-space()="Salt"])][not(option[normalize-space()="Category"])][not(option[normalize-space()="Tax Category"])]');
  await app.screenshot('TC_GRBI_296');
  await app.cleanup(async () => {
    // (YAML value, not used by click: Close without saving)
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(3);
  });
});
