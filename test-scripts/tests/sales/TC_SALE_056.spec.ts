// TC_SALE_056: Try selling with zero stock
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-014 (Stock row 15)
//   - Group: Stock effect
//   - Manual steps: Add item with 0 qty left
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Stock Negative allowed = No (set in the steps; it is the default here)
//   - Data: QA_Item_NoStock with no purchase (stock 0), QA_Party_Debtor
// Expected:
//   - System should block or warn (based on config)
// Destructive: yes
// spec-hash: 34c99cd3d4c896e5
import { test, expect } from '../../lib/fixtures';

test('Try selling with zero stock → in QA Mobile Trade → go to /dashboard → open Sale Bill → System should block or warn (based on config)', { tag: ['@TC_SALE_056', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_056', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with the Select Party window (the first-bill 'Set Transaction Preferences' popup no longer shows once a sale bill exists)
  await app.waitText('Select Party', { note: 'New bill opens with the Select Party window (the first-bill \'Set Transaction Preferences\' popup no longer shows once a sale bill exists)' });
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting', { insideModal: true });
  // Stock Negative allowed = No
  await app.select('#negativeAllowed', 'No', { note: 'Stock Negative allowed = No' });
  await app.sleep(2);
  await app.assertValue('#negativeAllowed', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Back to line 1 product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('QA_Item_NoStock');
  // Try to pick the zero-stock item
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_NoStock"]', { insideModal: true, note: 'Try to pick the zero-stock item' });
  // Confirm the pick
  await app.press('Enter', { note: 'Confirm the pick' });
  await app.sleep(2);
  // Select Item window stays open: the item is not taken
  await app.assertText('Total no of items', { note: 'Select Item window stays open: the item is not taken' });
  await app.press('Escape');
  await app.sleep(1);
  // Zero-stock item was not added to the bill
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]', { note: 'Zero-stock item was not added to the bill' });
  await app.screenshot('TC_SALE_056');
  // Close without saving
  await app.closeForm();
});
