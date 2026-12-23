// TC_SALE_193: Party inactive
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-085 (Ajay row 85)
//   - Group: Settings toggles
//   - Manual steps: Select inactive customer
//   - Needs: any trade
//   - Data: QA_Party_Inactive (Sundry Debtors, station Others, created once while verifying); the steps set its Status (Others tab > Others > Add Details) to Active and then De-Active
// Expected:
//   - A De-Active customer is not offered in the sale bill Select Party window (it cannot be selected); an Active one is
// Destructive: yes
// spec-hash: dbe7bef767ce122f
import { test, expect } from '../../lib/fixtures';

test('Party inactive → in QA Mobile Trade → go to /dashboard → pick QA_Party_Inactive → save → open Sale Bill → A De-Active customer is not offered in the sale bill Select Party win…', { tag: ['@TC_SALE_193', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_193', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+L opens Ledger Master
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Party_Inactive');
  await app.sleep(2.5);
  // Select the QA_Party_Inactive row
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Party_Inactive"]]//div[@col-id][1]', { note: 'Select the QA_Party_Inactive row' });
  // Edit QA_Party_Inactive
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Party_Inactive"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Party_Inactive');
  // Station loaded (the Others tab opens only when the required fields are filled)
  await app.assertValue('#ddlstation', 'Others');
  // Others tab
  await app.click('xpath=//ul[contains(@class,"nav-tabs")]//a[normalize-space(.)="Others"]');
  // Others: + Add Details
  await app.click('#btnOthers');
  await app.waitText('Other Info');
  // Status = Active
  await app.select('#ddlStatus', 'Active', { insideModal: true });
  await app.assertValue('#ddlStatus', 'Active');
  // Save the Other Info popup
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Update"]', { insideModal: true });
  await app.sleep(1.5);
  // F10 Update the party
  await app.press('F10');
  // Back on the Ledger list
  await app.waitText('Ledger Master');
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
  await app.sleep(1.5);
  // QA_Party_Inactive is listed (Active)
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Inactive"]');
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  // Close the bill without saving
  await app.closeForm();
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+L opens Ledger Master
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Party_Inactive');
  await app.sleep(2.5);
  // Select the QA_Party_Inactive row
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Party_Inactive"]]//div[@col-id][1]', { note: 'Select the QA_Party_Inactive row' });
  // Edit QA_Party_Inactive
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Party_Inactive"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Party_Inactive');
  // Station loaded (the Others tab opens only when the required fields are filled)
  await app.assertValue('#ddlstation', 'Others');
  // Others tab
  await app.click('xpath=//ul[contains(@class,"nav-tabs")]//a[normalize-space(.)="Others"]');
  // Others: + Add Details
  await app.click('#btnOthers');
  await app.waitText('Other Info');
  // Status = De-Active
  await app.select('#ddlStatus', 'De-Active', { insideModal: true });
  await app.assertValue('#ddlStatus', 'De-Active');
  // Save the Other Info popup
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Update"]', { insideModal: true });
  await app.sleep(1.5);
  // F10 Update the party
  await app.press('F10');
  // Back on the Ledger list
  await app.waitText('Ledger Master');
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
  await app.sleep(1.5);
  // QA_Party_Inactive is NOT listed in Select Party (De-Active)
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Inactive"]', { note: 'QA_Party_Inactive is NOT listed in Select Party (De-Active)' });
  await app.screenshot('TC_SALE_193');
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  // Close the bill without saving
  await app.closeForm();
});
