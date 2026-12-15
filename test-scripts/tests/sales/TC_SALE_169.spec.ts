// TC_SALE_169: Save bill with blank rate
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-062 (Ajay row 62)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add item → remove/blank rate → save
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Advance Setting > Indicate if Billing Rate is Zero = Indicate On Item (as found)
//   - Data: QA_Item_GST5, QA_Party_Debtor
// Expected:
//   - Clearing the rate shows the validation "Are you sure you want to go with 0 rate?" with Yes/No; choosing No does not save
// spec-hash: 8a47f73b16fb80ef
import { test, expect } from '../../lib/fixtures';

test('Save bill with blank rate → in QA Mobile Trade → go to /dashboard → open Sale Bill → Clearing the rate shows the validation "Are you sure you want to go w…', { tag: ['@TC_SALE_169', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_169', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Indicate if Billing Rate is Zero = Indicate On Item'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate On Item', { optionalEnv: true });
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
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate cell: clear the rate
  await app.press('Control+a');
  await app.press('Backspace');
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate validation: confirmation for a blank / 0 rate
  await app.waitText('Are you sure you want to go with 0 rate?');
  await app.screenshot('TC_SALE_169');
  // No: do not accept the 0 rate
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(1);
  // Nothing is saved
  await app.assertNoText('Sale Bill Saved Successfully');
  // Close without saving
  await app.closeForm();
});
