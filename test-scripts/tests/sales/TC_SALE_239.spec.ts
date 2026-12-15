// TC_SALE_239: Rate auto pick itemwise
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-010 (Ajay row 10)
//   - Group: General
//   - Manual steps: set rate auto to item master->add item in bill
//   - Needs: any trade
//   - Data: QA_Item_GST12 (S.Rate 100), QA_Item_GST5 (S.Rate 50) with stock, QA_Party_Debtor
// Expected:
//   - rate should show in grid as per item master
// spec-hash: 9a3415513ed790f7
import { test, expect } from '../../lib/fixtures';

test('Rate auto pick itemwise → in QA Mobile Trade → go to /dashboard → open Sale Bill → rate should show in grid as per item master', { tag: ['@TC_SALE_239', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_239', verifiedOn: '2026-11-18', createsData: false });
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
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Select Item window: Sale Rate of QA_Item_GST12 in the item master is 100.00
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Item_GST12"] and contains(.,"100.00")]', { note: 'Select Item window: Sale Rate of QA_Item_GST12 in the item master is 100.00' });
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
  // Rate of QA_Item_GST12 picked from the item master (100.00) without typing
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"100.00")]');
  // Rate of QA_Item_GST5 picked from the item master (50.00)
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="salePurchaseRate" and contains(.,"50.00")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"150.00")]');
  // Invoice Value 350.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"350.00")]');
  await app.screenshot('TC_SALE_239');
  // Close without saving
  await app.closeForm();
});
