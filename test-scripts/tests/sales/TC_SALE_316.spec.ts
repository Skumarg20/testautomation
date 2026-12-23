// TC_SALE_316: Before Open party select window make sure bill no data and store data should be populated
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-007 (Sale checklist row 7)
//   - Group: Multi store and unit
//   - Needs: any trade
// Expected:
//   - Bill No. is already filled with the next bill number when the Select Party window is open (store field: only in multi-store companies; not shown here)
// Destructive: yes
// spec-hash: 0edea8c16796d263
import { test, expect } from '../../lib/fixtures';

test('Before Open party select window make sure bill no data and store data should be… → in QA Mobile Trade → go to /dashboard → Bill No. is already filled with the next bill number when the Select…', { tag: ['@TC_SALE_316', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_316', verifiedOn: '2026-11-18', createsData: true });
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
  await app.waitText('QA_Item_Nil');
  // Pick QA_Item_Nil in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_Nil"]', { insideModal: true, note: 'Pick QA_Item_Nil in the Select Item window' });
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
  await app.assertVisible('#txt-itemLinkID-1');
  // Bill of 1 x 25 = 25.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"25.00")]');
  // Remember this bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'b1');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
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
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(.),"Select Party")]');
  // Behind the open Select Party window the Bill No. is already filled with the next number
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.b1+1}', { note: 'Behind the open Select Party window the Bill No. is already filled with the next number' });
  await app.screenshot('TC_SALE_316');
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  // Close without saving
  await app.closeForm();
});
