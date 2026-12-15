// TC_CPUR_186: Set item Min. and Max. Quantity in Modify Item > Advance Info > Quantity
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, reorder, masters, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Inventory Master > Item -> edit item -> Advance Info -> Quantity -> Min. Quantity 10, Max. Quantity 50 -> Update
//   - KB: careportal:297130#0
// Expected:
//   - Item saves with min 10 and max 50; values shown again on reopen
// Destructive: yes
// spec-hash: 550201b9995a96a5
import { test, expect } from '../../lib/fixtures';

test('Set item Min. and Max. Quantity in Modify Item > Advance Info > Quantity → in QA Billing General → pick QA_Item_GST12 → Item saves with min 10 and max 50; values shown again on reopen', { tag: ['@TC_CPUR_186', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_186', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  // Tick Advance Info if not ticked
  await app.click('#moreInfo:not(:checked)', { optional: true });
  await app.sleep(1);
  await app.clickText('Quantity', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//label[contains(normalize-space(),"Min. Quantity")]/following::input[1]');
  await app.press('Control+a');
  // Min. Quantity 10
  await app.fill('xpath=//label[contains(normalize-space(),"Min. Quantity")]/following::input[1]', '10');
  await app.click('xpath=//label[contains(normalize-space(),"Max. Quantity")]/following::input[1]');
  await app.press('Control+a');
  // Max. Quantity 50
  await app.fill('xpath=//label[contains(normalize-space(),"Max. Quantity")]/following::input[1]', '50');
  await app.press('Tab');
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  // Saved, back on the list
  await app.waitText('Item List');
  await app.assertNoText('Error');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Focus the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', 'QA_Item_GST12');
  await app.click('#moreInfo:not(:checked)', { optional: true });
  await app.sleep(1);
  // Min. Quantity kept (may show 10.000)
  await app.assertValue('xpath=//label[contains(normalize-space(),"Min. Quantity")]/following::input[1]', '10');
  // Max kept
  await app.assertValue('xpath=//label[contains(normalize-space(),"Max. Quantity")]/following::input[1]', '50');
  // Other fields unchanged
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await app.screenshot('TC_CPUR_186');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
