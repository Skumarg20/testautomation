// TC_CPUR_126: Purchase challan with Bill Discount and purchase type settings of its own window
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, challan, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Challan -> Settings -> Ask Bill Discount & Item Discount -> Bill Discount ticked; Advance Setting -> Ask Purchase Type = Yes; Calculation Type = Exclusive
//   - Manual steps: Purchase > Challan(+)
//   - KB: careportal:303319#0, careportal:307514#0, careportal:303326#0
// Expected:
//   - Bill Discount and Purchase Type fields appear in the challan; rate 100 at 12% qty 1 gives 112.00
// Destructive: yes
// spec-hash: f76e68c74380e882
import { test, expect } from '../../lib/fixtures';

test('Purchase challan with Bill Discount and purchase type settings of its own window → in QA GST Billing General → Bill Discount and Purchase Type fields appear in the challan; rate 10…', { tag: ['@TC_CPUR_126', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_126', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Ask Purchase Type = Yes', 'Calculation Type = Exclusive'] });
  // Precondition: Ask Purchase Type = Yes
  await app.ensureSetting('Ask Purchase Type = Yes', { optionalEnv: true });
  // Precondition: Calculation Type = Exclusive
  await app.ensureSetting('Calculation Type = Exclusive', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Purchase > Challan > Create
  await app.openScreen('purchase_challan');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the supplier list to reach the settings icon
  await app.press('Escape');
  await app.sleep(1.5);
  // Purchase Challan Settings: Calculation Type
  await app.formSetting('Calculation Type = Exclusive');
  // Advance Setting
  await app.formSetting('Ask Purchase Type at the time of Billing? = Yes');
  // Settings icon
  await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
  await app.sleep(2);
  // Tick Bill Discount
  await app.click('xpath=//label[contains(normalize-space(),"Bill Discount")]/preceding-sibling::input[@type="checkbox"] | //input[@type="checkbox"][following-sibling::*[contains(normalize-space(),"Bill Discount")]]');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Purchase Type field shown
  await app.assertText('Purchase Type');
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
  // 1 x 100 at 12% exclusive = 112.00
  await app.assertText('112.00');
  // Bill Discount field in the footer
  await app.assertText('Bill Disc');
  await app.screenshot('TC_CPUR_126');
  await app.cleanup(async () => {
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
