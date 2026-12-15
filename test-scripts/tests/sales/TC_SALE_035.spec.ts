// TC_SALE_035: Negative-stock warning setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-170 (Ajay row 170)
//   - Group: Stock effect
//   - Manual steps: Configure warning ON → sell into negative stock
//   - Needs: changes tenant settings, xdist group
//   - Setting: Sale Bill Setting > Stock Negative allowed = Yes, Advance Setting > Indicate if going in negative stock = Yes (set in the steps; Stock Negative allowed is put back to No at the end)
//   - Data: QA_Item_NoStock (stock 0), QA_Party_Debtor
// Expected:
//   - Negative-stock warning should appear
// Destructive: yes
// spec-hash: 9e3829ce44ab68b8
import { test, expect } from '../../lib/fixtures';

test('Negative-stock warning setting → in QA Mobile Trade → go to /dashboard → open Sale Bill → Negative-stock warning should appear', { tag: ['@TC_SALE_035', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_035', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Stock Negative allowed = Yes'] });
  // Precondition: Stock Negative allowed = Yes
  await app.ensureSetting('Stock Negative allowed = Yes', { optionalEnv: true, note: 'Precondition: Stock Negative allowed = Yes' });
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
  // Stock Negative allowed = Yes
  await app.select('#negativeAllowed', 'Yes', { note: 'Stock Negative allowed = Yes' });
  await app.sleep(2);
  await app.assertValue('#negativeAllowed', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Indicate if going in negative stock = Yes
  await app.select('#isGoingtoNegativeStock', 'Yes', { note: 'Indicate if going in negative stock = Yes' });
  await app.sleep(2);
  await app.assertValue('#isGoingtoNegativeStock', 'Yes');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Back to line 1 product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_NoStock');
  // Pick QA_Item_NoStock in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_NoStock"]', { insideModal: true, note: 'Pick QA_Item_NoStock in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  // Accept quantity 1 of an item with 0 stock
  await app.press('Enter', { note: 'Accept quantity 1 of an item with 0 stock' });
  // Warning toast: stock going negative
  await app.waitText('Stock Going In Negative!', { note: 'Warning toast: stock going negative' });
  await app.screenshot('TC_SALE_035');
  // Billing is still allowed (Yes = indicate only)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting', { insideModal: true });
  // Restore Stock Negative allowed = No
  await app.select('#negativeAllowed', 'No', { note: 'Restore Stock Negative allowed = No' });
  await app.sleep(2);
  await app.assertValue('#negativeAllowed', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  // Close without saving
  await app.closeForm();
});
