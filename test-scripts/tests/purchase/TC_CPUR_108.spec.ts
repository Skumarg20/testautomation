// TC_CPUR_108: Purchase order free column and bill discount follow the order's own settings
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, order, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Order Settings -> Free Quantity Required in Purchase = Yes; Ask Bill Discount & Item Discount -> Bill Discount ticked
//   - Manual steps: Purchase > Order(+)
//   - KB: careportal:307788#0, careportal:303323#0
// Expected:
//   - Free column and Bill Discount field are shown in the purchase order; switching them off hides them
// Destructive: yes
// spec-hash: 4ad3507a341ab0aa
import { test, expect } from '../../lib/fixtures';

test('Purchase order free column and bill discount follow the order\'s own settings → in QA GST Billing General → open Purchase Order → Free column and Bill Discount field are shown in the purchase order…', { tag: ['@TC_CPUR_108', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_108', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Free Quantity Required in Purchase = Yes'] });
  // Precondition: Free Quantity Required in Purchase = Yes
  await app.ensureSetting('Free Quantity Required in Purchase = Yes', { optionalEnv: true });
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
  await app.formSetting('Free Quantity Required in Purchase = Yes');
  // Settings icon
  await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
  await app.sleep(2);
  // Tick Bill Discount
  await app.click('xpath=//input[@type="checkbox"][following-sibling::*[contains(normalize-space(),"Bill Discount")]] | //label[contains(normalize-space(),"Bill Discount")]');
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
  await app.assertVisible('#txt-quantity-0');
  // Free column shown
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Free"]');
  // Bill Discount field shown
  await app.assertText('Bill Disc');
  await app.screenshot('TC_CPUR_108_on');
  await app.formSetting('Free Quantity Required in Purchase = No');
  await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
  await app.sleep(2);
  // Untick Bill Discount
  await app.click('xpath=//input[@type="checkbox"][following-sibling::*[contains(normalize-space(),"Bill Discount")]] | //label[contains(normalize-space(),"Bill Discount")]');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(2);
  // Free column hidden
  await app.assertNotVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Free"]');
  // Bill Discount field hidden
  await app.assertNoText('Bill Disc');
  await app.screenshot('TC_CPUR_108_off');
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
