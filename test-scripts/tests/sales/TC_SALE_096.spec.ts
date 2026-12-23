// TC_SALE_096: Sale promotion not applicable
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-131 (Ajay row 131)
//   - Group: Discount and scheme
//   - Manual steps: Create scheme for another item → bill different item
//   - Needs: any trade
//   - Settings: Sales Promotions = Yes during the case (the steps set it and put it back to No)
//   - Data: scheme QA_Scheme_GST12 (Item - Free/Discount, item QA_Item_Nil, >= 10, Free Same Item 1) in Master > Sales Promotions; QA_Item_GST12 with stock
// Expected:
//   - Scheme should not apply
// Destructive: yes
// spec-hash: e266266534455ab0
import { test, expect } from '../../lib/fixtures';

test('Sale promotion not applicable → in QA Mobile Trade → set Sales Promotions = Yes → go to /dashboard → open Sale Bill → set Sales Promotions = No → Scheme should not apply', { tag: ['@TC_SALE_096', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_096', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sales Promotions = Yes during the case'] });
  // Precondition: Sales Promotions = Yes during the case
  await app.ensureSetting('Sales Promotions = Yes during the case', { optionalEnv: true });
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
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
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
  // QA_Item_GST12 qty 10 (meets the >= 10 of the scheme, but the scheme is for QA_Item_Nil)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"10.00")]');
  // No free quantity on QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.00")]');
  // Load Scheme button on the bill
  await app.clickText('Load Scheme');
  await app.waitText('Applicable Scheme');
  // The window lists QA_Scheme_GST12 (scheme of another item)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Scheme_GST12"]]');
  // No Apply tick: the scheme is not applicable to QA_Item_GST12
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Scheme_GST12"]]//span[starts-with(@id,"GridApplybtn")]');
  await app.screenshot('TC_SALE_096');
  // Close the Applicable Scheme window
  await app.press('Escape');
  await app.sleep(1);
  // Free quantity still 0.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"0.00")]');
  // Invoice Value 1,000.00 = 10 x 100, no scheme
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"1,000.00")]');
  // Esc Close button on the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Put Sales Promotions back to No (company default here)
  await app.setSetting('Sales Promotions = No');
  await app.assertSetting('Sales Promotions = No');
});
