// TC_GRBI_142: Item multi unit: conversion quantity 0 is refused
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, masters, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Item > Multi Unit -> 2nd row unit BOX -> Quantity 0 -> Enter
//   - KB: multiunit.component.ts:761-795 isEnteredRateQtyValid (Quantity must be > 0 else AlertMsg.saleBillQty)
// Expected:
//   - Warning AlertMsg.saleBillQty (quantity must be greater than zero) and the cell stays in edit
// Destructive: yes
// spec-hash: b78fef6c5af2537a
import { test, expect } from '../../lib/fixtures';

test('Item multi unit: conversion quantity 0 is refused → in QA Grocery → set Multi Unit Required In Sale = Yes → Warning AlertMsg.saleBillQty (quantity must be greater than zero) and…', { tag: ['@TC_GRBI_142', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_142', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Multi unit fields on Create Item
  await app.setSetting('Multi Unit Required In Sale = Yes');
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
  await app.fill('#txtProduct', 'QA_Itm_142_MU');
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
  // Row 2 qty 0
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="quantity"]');
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // 0 not accepted (AlertMsg.saleBillQty)
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index="1"]//div[@col-id="quantity"][normalize-space()="0"]');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.screenshot('TC_GRBI_142');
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
