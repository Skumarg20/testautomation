// TC_SALE_127: Create new sale bill with multiple items
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-003 (Ajay row 3)
//   - Group: GST and tax
//   - Manual steps: open bill-> add multiple items-> save
//   - Needs: any trade
//   - Data: QA_Item_GST12, QA_Item_GST5, QA_Item_GST18 with stock (purchase QA-P1), QA_Party_Debtor
//   - Note: F10 first moves to Bill Discount because Ask Bill Discount is on; the second F10 saves
// Expected:
//   - Bill should be created successfully
// Destructive: yes
// spec-hash: aed4975cac1fcc37
import { test, expect } from '../../lib/fixtures';

test('Create new sale bill with multiple items → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → Bill should be created successfully', { tag: ['@TC_SALE_127', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_127', verifiedOn: '2026-11-18', createsData: true });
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
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 2 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 3 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-2');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST18');
  // Pick QA_Item_GST18 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST18"]', { insideModal: true, note: 'Pick QA_Item_GST18 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 1 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-3');
  await app.assertText('Total : 3 Product');
  // Invoice Value 200 + 150 + 200 = 550
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"550.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill with 3 items
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // New bill for QA_Party_Debtor, 550.00, is in the list
  await app.assertVisible('xpath=//div[@row-index="0" and .//*[contains(.,"QA_Party_Debtor")] and .//*[contains(.,"550.00")]]');
  await app.screenshot('TC_SALE_127');
});
