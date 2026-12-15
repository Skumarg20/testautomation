// TC_MCAU_080: Mobile Trade: serial item with no stock cannot be sold (negative not allowed)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, sales, negative, stock, passed
// Preconditions:
//   - Settings: negative stock = No (Mobile default)
//   - Data: serial item with 0 stock
//   - Manual steps: Sale Bill -> item -> Qty 1
//   - KB: business-type-matrix row 151 (BT 12 = 2); 09 doc K14 ('Available stock is ' + qty alert, Common.service.ts:2964-2976)
//   - Data: QA_Item_IMEI_Zero (serial item, group QA_Mobile_Grp, never purchased; created 2026-11-19)
// Expected:
//   - Sale is refused (no serial to select / available stock alert); bill cannot be saved with the item
// spec-hash: 7f1154916bbe2fee
import { test, expect } from '../../lib/fixtures';

test('Mobile Trade: serial item with no stock cannot be sold (negative not allowed) → in QA Mobile Trade → go to /dashboard → Sale is refused (no serial to select / available stock alert); bill c…', { tag: ['@TC_MCAU_080', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_080', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['negative stock = No'] });
  // Precondition: negative stock = No
  await app.ensureSetting('negative stock = No', { optionalEnv: true, note: 'Precondition: negative stock = No' });
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Space in Party Name opens the Select Party window
  await app.press('Space', { note: 'Space in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI_Zero');
  // QA_Item_IMEI_Zero shows stock 0.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_IMEI_Zero"]]//div[@col-id][normalize-space()="0.00"]', { note: 'QA_Item_IMEI_Zero shows stock 0.00' });
  // Pick QA_Item_IMEI_Zero (serial item, no stock)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_Zero"]', { insideModal: true, note: 'Pick QA_Item_IMEI_Zero (serial item, no stock)' });
  await app.sleep(1);
  // Enter to take it
  await app.press('Enter');
  await app.sleep(2.5);
  // Item is not taken: the Select Item window stays open
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Select Item")]', { note: 'Item is not taken: the Select Item window stays open' });
  // No serial window opens (nothing to select)
  await app.assertNotVisible('xpath=//*[contains(text(),"Avl. Serial No")]', { note: 'No serial window opens (nothing to select)' });
  await app.screenshot('TC_MCAU_080');
  // Close the Select Item window
  await app.press('Escape', { note: 'Close the Select Item window' });
  await app.sleep(1.5);
  // The bill has no line with the item
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"QA_Item_IMEI_Zero")]');
  // Settings icon on the bill
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting', { insideModal: true });
  // Negative stock allowed = No (Mobile default)
  await app.assertValue('#negativeAllowed', 'No', { note: 'Negative stock allowed = No (Mobile default)' });
  // Close the settings panel
  await app.click('xpath=//control-room//button[contains(@class,"itemcontrolClose")]');
  await app.sleep(1);
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
