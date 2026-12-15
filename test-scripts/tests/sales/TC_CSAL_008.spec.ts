// TC_CSAL_008: F8 on a party in the Select Party window shows that party's outstanding
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Data: party with at least one unpaid bill
//   - Manual steps: Sale > Bill > Create -> Select Party window -> highlight party -> F8
//   - KB: careportal:308179
// Expected:
//   - Party-wise outstanding (bill-wise list) of the highlighted party is displayed
// Destructive: yes
// spec-hash: 8959244dcc67204e
import { test, expect } from '../../lib/fixtures';

test('F8 on a party in the Select Party window shows that party\'s outstanding → in QA Mobile Trade → go to /dashboard → Party-wise outstanding (bill-wise list) of the highlighted party is d…', { tag: ['@TC_CSAL_008', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_008', verifiedOn: '2026-11-18', createsData: true });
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
  // Remember this unpaid bill's number
  await app.readValue('[formcontrolname="entryNo"]', 'b1');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save an unpaid 25.00 bill for QA_Party_Debtor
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
  // Party list loaded
  await app.waitText('QA_Party_Debtor');
  await app.sleep(1);
  // Search box of Select Party
  await app.click('#SearchBox', { insideModal: true, note: 'Search box of Select Party' });
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.press('a');
  await app.press('r');
  await app.press('t');
  await app.press('y');
  await app.press('_');
  await app.press('D');
  await app.sleep(2);
  // QA_Party_Debtor is highlighted
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(concat(" ",@class," ")," ag-row ")][contains(@class,"ag-row-selected") or contains(@class,"ag-row-focus")][.//*[normalize-space(text())="QA_Party_Debtor"]]');
  // F8: Outstanding of the highlighted party
  await app.press('F8');
  await app.sleep(3.5);
  // Outstanding window (bill-wise list)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Outstanding") and contains(.,"Branch Code") and contains(.,"Due Date")]');
  // It lists the party's unpaid bill just saved (bill no. read before saving)
  await app.assertText('{ctx.b1}');
  await app.screenshot('TC_CSAL_008');
  // Close Outstanding
  await app.press('Escape');
  await app.sleep(1);
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  // Close without saving
  await app.closeForm();
});
