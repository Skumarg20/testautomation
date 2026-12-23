// TC_SALE_299: After party selection focus navigate to product
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-012 (Sale checklist row 12)
//   - Group: Keyboard and navigation
//   - Needs: any trade
// Expected:
//   - After party selection the focus moves to the Product cell of the first grid line; Enter opens the Select Item window
// spec-hash: 201eb2a23c1185b3
import { test, expect } from '../../lib/fixtures';

test('After party selection focus navigate to product → in QA Mobile Trade → go to /dashboard → open Sale Bill → After party selection the focus moves to the Product cell of the firs…', { tag: ['@TC_SALE_299', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_299', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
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
  // After picking the party the cursor is in the Product cell of line 1
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Enter in the Product cell opens the Select Item window
  await app.press('Enter', { note: 'Enter in the Product cell opens the Select Item window' });
  await app.waitText('Total no of items');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  await app.screenshot('TC_SALE_299');
  // Close the Select Item window
  await app.press('Escape', { note: 'Close the Select Item window' });
  await app.sleep(1);
  // Close without saving
  await app.closeForm();
});
