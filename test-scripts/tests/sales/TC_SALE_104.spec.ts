// TC_SALE_104: Last deal party-wise
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-139 (Ajay row 139)
//   - Group: Discount and scheme
//   - Manual steps: Configure party-wise last deal → select party/item
//   - Needs: changes tenant settings, xdist group
//   - Setting: Sale Bill Setting > Last deal in Sale = ItemWise (as found; options ItemWise / No)
//   - Data: sale bills 0000001-0000004 of QA_Party_Debtor with QA_Item_GST12; Cash Account has no bill of that item
// Expected:
//   - With Last deal in Sale = ItemWise, picking an item shows the previous deals of that item for the selected party only (bill no., date, qty, rate, MRP, discounts)
//   - A party with no earlier deal of the item gets no last-deal window
// spec-hash: 521c7672c0b04821
import { test, expect } from '../../lib/fixtures';

test('Last deal party-wise → in QA Mobile Trade → go to /dashboard → open Sale Bill → With Last deal in Sale = ItemWise, picking an item shows the previous…', { tag: ['@TC_SALE_104', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_104', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Last deal in Sale = ItemWise'] });
  // Precondition: Last deal in Sale = ItemWise
  await app.ensureSetting('Last deal in Sale = ItemWise', { optionalEnv: true });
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
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Last deal window opens over the grid for QA_Party_Debtor + QA_Item_GST12
  await app.waitText('Bill Date');
  // It lists this party's earlier bills of the item (e.g. 0000002)
  await app.assertVisible('xpath=//*[normalize-space(text())="0000002"]');
  await app.screenshot('TC_SALE_104');
  // Close without saving
  await app.closeForm();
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
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('Cash Account');
  // Pick party Cash Account in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="Cash Account"]', { insideModal: true, note: 'Pick party Cash Account in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  await app.sleep(2);
  // Cash Account never bought QA_Item_GST12: no last deal shown (the other party's deals are not offered)
  await app.assertNoText('Bill Date');
  await app.screenshot('TC_SALE_104_cash');
  // Close without saving
  await app.closeForm();
});
