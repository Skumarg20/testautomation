// TC_MCAU_015: Parameter mode hides the normal grid columns in Sale and Purchase bill
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, settings, ui, passed
// Preconditions:
//   - Settings: Parameters wise Inventory = Yes (default for types 2, 12, 19)
//   - Manual steps: Sale > Bill -> Create; Purchase > Bill -> Create; compare the grid columns with a Billing [General] company
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 (CR 4202 turns the whole editor into parameter mode, many grid columns hidden: sale.factory.ts:106, purchase.bill.factory.ts:109)
// Expected:
//   - In the type 2/12/19 company the batch-related columns are not shown in the item grid
// spec-hash: a86895da4bafa9da
import { test, expect } from '../../lib/fixtures';

test('Parameter mode hides the normal grid columns in Sale and Purchase bill → in QA Mobile Trade → go to /dashboard → open Sale Bill → In the type 2/12/19 company the batch-related columns are not shown i…', { tag: ['@TC_MCAU_015', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_015', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Parameters wise Inventory = Yes'] });
  // Precondition: Parameters wise Inventory = Yes
  await app.ensureSetting('Parameters wise Inventory = Yes', { optionalEnv: true });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Parameter mode is on (default for Mobile Trade; cannot be switched off)
  await app.assertSetting('Parameters wise Inventory = Yes');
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
  // Grid column 'Product' shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Product"]');
  // Grid column 'Qty' shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Qty"]');
  // Grid column 'Sale Rate' shown (the label is 'Rate' in some companies)
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Sale Rate" or normalize-space(.)="Rate"]');
  // Grid column 'Batch' not shown
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Batch"]', { note: 'Grid column \'Batch\' not shown' });
  // Grid column 'Exp. Date' not shown
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Exp. Date"]');
  // Grid column 'Free' not shown
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Free"]');
  await app.screenshot('TC_MCAU_015');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(2);
  // Manual entry (if asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Grid column 'Product' shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Product"]');
  // Grid column 'Qty' shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Qty"]');
  // Grid column 'Rate' shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Rate"]');
  // Grid column 'Batch' not shown
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Batch"]', { note: 'Grid column \'Batch\' not shown' });
  // Grid column 'Exp. Date' not shown
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space(.)="Exp. Date"]');
  await app.screenshot('TC_MCAU_015_pur');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
