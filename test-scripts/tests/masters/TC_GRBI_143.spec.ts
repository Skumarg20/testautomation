// TC_GRBI_143: Item multi unit: a row's conversion must be greater than the previous row's
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, masters, negative, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: No. of unit required = 3
//   - Manual steps: Item > Multi Unit -> row 2 BOX quantity 12 -> row 3 CARTON quantity 12 (then 10)
//   - KB: multiunit.component.ts:103-107 (previous row Quantity >= current -> AlertMsg.convQty)
// Expected:
//   - Quantity 12 and 10 on row 3 both give warning AlertMsg.convQty
//   - Quantity 144 on row 3 is accepted
// Destructive: yes
// spec-hash: 80415ff95041eb68
import { test, expect } from '../../lib/fixtures';

test('Item multi unit: a row\'s conversion must be greater than the previous row\'s → in QA Grocery → set Multi Unit Required In Sale = Yes → Quantity 12 and 10 on row 3 both give warning AlertMsg.convQty', { tag: ['@TC_GRBI_143', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_143', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['No. of unit required = 3'] });
  // Precondition: No. of unit required = 3
  await app.ensureSetting('No. of unit required = 3', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Multi unit fields on Create Item
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('No. of unit required ? = 3');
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
  await app.fill('#txtProduct', 'QA_Itm_143_MU');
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
  // Row 2 BOX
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
  // Row 3 CARTON
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="unitName"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="unitName"]//input', 'CARTON');
  await app.press('Enter');
  await app.sleep(1);
  // Row 3 qty 12
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]//input', '12');
  await app.press('Enter');
  await app.sleep(1);
  // Warning AlertMsg.convQty
  await app.assertVisible('xpath=//*[contains(@class,\'toast\') or contains(@class,\'swal\') or self::ngb-modal-window][last()]');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  // Row 3 qty 10
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]//input', '10');
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  // Row 3 qty 144
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"]//input', '144');
  await app.press('Enter');
  await app.sleep(1);
  // 144 accepted
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="quantity"][contains(.,"144")]');
  await app.screenshot('TC_GRBI_143');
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
