// TC_SALE_176: Delete middle item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-106 (Ajay row 106)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add 3 items → delete middle
//   - Needs: any trade
//   - Data: QA_Item_GST12, QA_Item_GST5, QA_Item_GST18 with stock (purchase QA-P1), QA_Party_Debtor
// Expected:
//   - Remaining items and totals should remain correct
// spec-hash: fd2ee171825251e0
import { test, expect } from '../../lib/fixtures';

test('Delete middle item → in QA Mobile Trade → go to /dashboard → open Sale Bill → Remaining items and totals should remain correct', { tag: ['@TC_SALE_176', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_176', verifiedOn: '2026-11-18', createsData: false });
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
  // Middle line before delete
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.assertText('Total : 3 Product');
  // Delete icon of the middle line
  await app.click('#Griddeletetbtn1');
  await app.waitText('Do you want to delete this');
  // Confirm delete
  await app.click('#btnYes', { insideModal: true });
  // First line stays
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Last line moved up to line 2
  await app.assertValue('#txt-itemLinkID-1', 'QA_Item_GST18');
  // Its amount 1 x 200 unchanged
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.assertText('Total : 2 Product');
  await app.assertNoText('QA_Item_GST5');
  // Invoice value 200 + 200 = 400
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"400.00")]');
  await app.screenshot('TC_SALE_176');
  // Close without saving
  await app.closeForm();
});
