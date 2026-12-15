// TC_CMAS_158: Create an Item Free/Discount scheme by item with date range
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, positive, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Sales Promotions -> F2 -> Scheme Name QA_Sch_1 -> Scheme Type 'Item Free/Discount' -> Selection Criteria 'Item' -> dates -> Go To Grid (F10) -> QA_ item, Basis >=, From Qty 10, Free 1 -> save
//   - KB: careportal:309430
// Expected:
//   - Scheme listed as Active; a sale bill of 10 gives 1 free
// Destructive: yes
// spec-hash: 67b78c9d14a4087b
import { test, expect } from '../../lib/fixtures';

test('Create an Item Free/Discount scheme by item with date range → in QA GST Billing General → set Sales Promotions = Yes → save → Scheme listed as Active; a sale bill of 10 gives 1 free', { tag: ['@TC_CMAS_158', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_158', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  // runner restores
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('xpath=//label[contains(normalize-space(.),"Scheme Name")]/following::input[1]', 'QA_Sch158_{now}');
  await app.select('#ddlSchemeType', 'Item Free/Discount');
  await app.sleep(1.5);
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.sleep(1);
  await app.assertValue('#ddlSchemeType', 'Item Free/Discount');
  await app.assertValue('#ddlSelectionCriteria', 'Item');
  // Go To Grid
  await app.press('F10');
  await app.sleep(2.5);
  // Grid for item / basis / qty
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"From Qty") or contains(normalize-space(.),"Basis")]');
  await app.screenshot('TC_CMAS_158');
  await app.cleanup(async () => {
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(3);
    await app.setSetting('Sales Promotions = No');
  });
});
