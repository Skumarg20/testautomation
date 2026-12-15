// TC_CPUR_107: Purchase order calculation type Exclusive gives 112 for rate 100 at 12%
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, order, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Order Settings -> Calculation Type = Exclusive
//   - Manual steps: purchase order item 12% qty 1 rate 100
//   - KB: careportal:303325#0
// Expected:
//   - Order amount 112.00; with Inclusive 100.00
// Destructive: yes
// spec-hash: c22bbfd6c0e15977
import { test, expect } from '../../lib/fixtures';

test('Purchase order calculation type Exclusive gives 112 for rate 100 at 12% → in QA GST Billing General → open Purchase Order → pick QA_Supplier → Order amount 112.00; with Inclusive 100.00', { tag: ['@TC_CPUR_107', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_107', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Calculation Type = Exclusive'] });
  // Precondition: Calculation Type = Exclusive
  await app.ensureSetting('Calculation Type = Exclusive', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Purchase > Order > Create
  await app.openScreen('purchase_order');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the supplier list to reach the settings icon
  await app.press('Escape');
  await app.sleep(1.5);
  // Order settings: Exclusive
  await app.formSetting('Calculation Type = Exclusive');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // Exclusive: 100 + 12% = 112.00
  await app.assertText('112.00');
  await app.screenshot('TC_CPUR_107_excl');
  // Order settings: Inclusive
  await app.formSetting('Calculation Type = Inclusive');
  await app.sleep(2);
  // Inclusive: taxable 89.29
  await app.assertText('89.29');
  // Inclusive: tax 10.71
  await app.assertText('10.71');
  await app.screenshot('TC_CPUR_107_incl');
  await app.cleanup(async () => {
    // Put the order setting back
    await app.formSetting('Calculation Type = Exclusive');
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
