// TC_GRBI_141: Item multi unit grid: row 0 is the fixed base unit and up to 'No. of unit required' rows are allowed
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, masters, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Multi Unit Required In Sale = Yes; No. of unit required = 2
//   - Manual steps: Master > Inventory Master > Item > Create -> Unit 1st PCS -> open Multi Unit
//   - KB: item-and-pricing-masters.md 6.7 (ItemMultiUnitComponent; 2321 number of unit rows; row 0 fixed base unit)
// Expected:
//   - First row shows the base unit and cannot be changed
//   - Number of unit rows is limited by the setting
// Destructive: yes
// spec-hash: e8caa301190b7908
import { test, expect } from '../../lib/fixtures';

test('Item multi unit grid: row 0 is the fixed base unit and up to \'No. of unit requi… → in QA Grocery → set Multi Unit Required In Sale = Yes → First row shows the base unit and cannot be changed', { tag: ['@TC_GRBI_141', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_141', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Multi Unit Required In Sale = Yes', 'No. of unit required = 2'] });
  // Precondition: Multi Unit Required In Sale = Yes
  await app.ensureSetting('Multi Unit Required In Sale = Yes', { optionalEnv: true });
  // Precondition: No. of unit required = 2
  await app.ensureSetting('No. of unit required = 2', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Multi unit fields on Create Item
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('No. of unit required ? = 2');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', 'QA_Itm_141_MU');
  await app.click('#unit');
  // Unit 1st PCS
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Multi Unit button (ItemMultiUnitComponent)
  await app.clickText('Multi Unit', { exact: false });
  await app.sleep(2);
  // Multi unit window open
  await app.assertVisible('xpath=//ngb-modal-window');
  // Row 1 = base unit PCS
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][contains(normalize-space(.),"PCS")]');
  // Try to change the base unit
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="unitName"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.press('B');
  await app.press('Enter');
  await app.sleep(1);
  // Row 1 still PCS (fixed)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][contains(normalize-space(.),"PCS")]');
  // Row 2 unit BOX
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="unitName"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="unitName"]//input', 'BOX');
  await app.press('Enter');
  await app.sleep(1);
  // Row 2 qty 12
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="quantity"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="quantity"]//input', '12');
  await app.press('Enter');
  await app.sleep(1);
  // Try a 3rd row
  await app.press('ArrowDown');
  await app.sleep(1);
  // Only 2 unit rows allowed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index="2"]');
  await app.screenshot('TC_GRBI_141');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Put back
    await app.setSetting('Multi Unit Required In Sale = No');
  });
});
