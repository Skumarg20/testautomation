// TC_CPUR_053: Item with no store selected cannot be saved in a purchase bill
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, negative, validation, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Multi Store = Yes
//   - Manual steps: purchase bill -> item row with store cleared -> Save
//   - Open question: re-checked KB - 02-frontend-architecture.md F-38 quotes AlertMsg.StoreError as 'Store not selecte...' (cut); full text not found in a second code query.
//   - KB: codekb md sales-purchase/17 part-4 (save stops for an item without a store)
// Expected:
//   - Save is stopped and the row without store is pointed out
// Destructive: yes
// spec-hash: 18b6f871932bf0a4
import { test, expect } from '../../lib/fixtures';

test('Item with no store selected cannot be saved in a purchase bill → in QA GST Billing General → set Multi Store = Yes → pick QA_Supplier → save → Save is stopped and the row without store is pointed out', { tag: ['@TC_CPUR_053', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_053', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Multi Store = Yes'] });
  // Precondition: Multi Store = Yes
  await app.ensureSetting('Multi Store = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.setSetting('Multi Store = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-053-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-053-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // past Invoice Date
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Store cell (col-id guessed)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="storeLinkID"]');
  await app.sleep(1);
  await app.press('Control+a');
  // Clear Store
  await app.press('Delete');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  // Save stopped with a store error
  await app.waitText('Store');
  await app.screenshot('TC_CPUR_053');
  // Still on the unsaved bill
  await app.assertVisible('input[id^="txtentryNo"]');
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Nothing saved
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-053-{now}"]]');
});
