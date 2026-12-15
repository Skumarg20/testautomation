// TC_SALE_038: Stock + promotion
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-181 (Ajay row 181)
//   - Group: Stock effect
//   - Manual steps: Apply promotion → save bill
//   - Needs: any trade
//   - Data: scheme QA_Scheme_GST12 (Item - Free/Discount, item QA_Item_Nil, >= 10, Free Same Item 1) in Master > Sales Promotions; QA_Item_GST12 and QA_Item_Nil with stock
//   - Settings: Sales Promotions = Yes (set by the first steps; the always: true clean-up steps put it back to No)
// Expected:
//   - Correct promotional quantity/value and stock should update
// Known issue: yes
// Destructive: yes
// spec-hash: 821c2dcf59aa2fe5
import { test, expect } from '../../lib/fixtures';

test('Stock + promotion → in QA Mobile Trade → set Sales Promotions = Yes → go to /dashboard → open Sale Bill → save → set Sales Promotions = No → Correct promotional quantity/value and stock should update', { tag: ['@TC_SALE_038', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_038', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sales Promotions = Yes'] });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  // Precondition: Sales Promotions = Yes (Scheme Management active)
  await app.setSetting('Sales Promotions = Yes');
  await app.ensureSetting('Sales Promotions = Yes');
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
  // Remember QA_Item_Nil stock before the bill
  await app.readValue('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_Nil"]]//div[@col-id="Opening"]', 'stock0', { note: 'Remember QA_Item_Nil stock before the bill' });
  // Pick QA_Item_Nil in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_Nil"]', { insideModal: true, note: 'Pick QA_Item_Nil in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 10 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // QA_Item_Nil qty 10 (scheme QA_Scheme_GST12: >= 10 -> 1 free of the same item) (first match: the Total row also has row-index 0)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"10.00")])[1]');
  // Load Scheme button on the bill
  await app.clickText('Load Scheme');
  await app.waitText('Applicable Scheme');
  // Scheme QA_Scheme_GST12 is applicable (green Apply tick)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Scheme_GST12"]]//span[starts-with(@id,"GridApplybtn")]');
  // Apply the scheme
  await app.click('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Scheme_GST12"]]//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_SALE_038_applied');
  // Close the window if it is still open
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Free same item: Free column shows 1.00 (first match: the Total row also has row-index 0)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.00")])[1]');
  // Amount stays 10 x 25 = 250.00 (free goods are not charged) (first match: the Total row also has row-index 0)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"250.00")])[1]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill with 10 + 1 free
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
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
  // Open Select Item to see stock
  await app.press('Enter', { note: 'Open Select Item to see stock' });
  await app.waitText('QA_Item_Nil');
  await app.sleep(1);
  // Stock fell by 11 (10 sold + 1 free)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_Nil"]]//div[@col-id="Opening" and contains(.,"{ctx.stock0-11}")]', { note: 'Stock fell by 11 (10 sold + 1 free)' });
  await app.screenshot('TC_SALE_038_stock');
  await app.cleanup(async () => {
    await app.press('Escape');
    // Close without saving
    await app.closeForm();
    // Clean-up: close any open window
    await app.press('Escape', { optional: true });
    // Clean-up: leave an unsaved bill if the run stopped inside it
    await app.closeForm({ optional: true });
    // Yes, exit without saving (only shown when a bill was open)
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Dashboard before changing the setting
    await app.goto('/dashboard');
    await app.waitText('Net Sale');
    // Clean-up: put Sales Promotions back to No
    await app.setSetting('Sales Promotions = No');
    await app.assertSetting('Sales Promotions = No');
  });
});
