// TC_GRBI_144: Item multi unit: purchase rate above sale rate on a unit row is refused
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, masters, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Set Unitwise Sales/Purchase rate? (2323) = Yes (shows Pur. Rate / Sale Rate columns)
//   - Manual steps: Item > Multi Unit -> BOX row Sale Rate 550 -> Pur. Rate 600
//   - KB: multiunit.component.ts:109-115 (PurchaseRate > SaleRate -> AlertMsg.purchaseRate; SaleRate < PurchaseRate also refused); item-and-pricing-masters.md 6.7 (2323 shows the rate columns)
// Expected:
//   - Warning AlertMsg.purchaseRate; value not accepted
//   - Pur. Rate 500 with Sale Rate 550 is accepted
// Destructive: yes
// spec-hash: 1d288b9b3dec3194
import { test, expect } from '../../lib/fixtures';

test('Item multi unit: purchase rate above sale rate on a unit row is refused → in QA Grocery → set Multi Unit Required In Sale = Yes → Warning AlertMsg.purchaseRate; value not accepted', { tag: ['@TC_GRBI_144', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_144', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Set Unitwise Sales/Purchase rate? = Yes'] });
  // Precondition: Set Unitwise Sales/Purchase rate? = Yes
  await app.ensureSetting('Set Unitwise Sales/Purchase rate? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Multi unit fields on Create Item
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('Set Unitwise Sales/Purchase rate? = Yes');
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
  await app.fill('#txtProduct', 'QA_Itm_144_MU');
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
  // Sale Rate 550
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="saleRate"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="saleRate"]//input', '550');
  await app.press('Enter');
  await app.sleep(1);
  // Pur. Rate 600
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"]//input', '600');
  await app.press('Enter');
  await app.sleep(1);
  // 600 > 550 refused (AlertMsg.purchaseRate)
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"][contains(.,"600")]');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  // Pur. Rate 500
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"]//input', '500');
  await app.press('Enter');
  await app.sleep(1);
  // 500 accepted
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="purchaseRate"][contains(.,"500")]');
  await app.cleanup(async () => {
    await app.setSetting('Set Unitwise Sales/Purchase rate? = No');
  });
  await app.screenshot('TC_GRBI_144');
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
