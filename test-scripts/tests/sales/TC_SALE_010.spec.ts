// TC_SALE_010: Save a future-dated bill when future billing is on
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-10
//   - Status: Ported, asserts print preview
//   - Setting: Sale Future Date Billing = Yes for the test (steps put back No)
//   - Cash bills need a patient: CASH Patient
// Expected:
//   - With Sale Future Date Billing = Yes a future date is accepted
//   - The future-dated bill saves and the print popup with Preview appears
// Destructive: yes
// spec-hash: 74911bd20de35678
import { test, expect } from '../../lib/fixtures';

test('Save a future-dated bill when future billing is on → in QA Chemist → set Sale Future Date Billing = Yes → open Sale Bill → save → With Sale Future Date Billing = Yes a future date is accepted', { tag: ['@TC_SALE_010', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_010', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Sale Future Date Billing = Yes for the test'] });
  // Precondition: Sale Future Date Billing = Yes for the test
  await app.ensureSetting('Sale Future Date Billing = Yes for the test', { optionalEnv: true });
  await app.setSetting('Sale Future Date Billing = Yes');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Type tomorrow's date (future date)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '19-11-2026');
  await app.press('Enter');
  // Future date accepted
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '19-11-2026');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003
  await app.fill('#txt-tmp_barcode-0', '21110003');
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]');
  // Leave the line (closes the Last Deal panel that covers the header)
  await app.press('Enter');
  await app.sleep(1);
  // Patient Name (required for a cash bill)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  // Patient list loaded
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  // Print popup (preview/print choice) appears
  await app.assertText('Select Format');
  await app.screenshot('TC_SALE_010');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the new empty bill (no question asked)
  await app.press('Escape');
  await app.sleep(3);
  // Back on the dashboard
  await app.assertText('Welcome To Marg Books');
  // Put the setting back
  await app.setSetting('Sale Future Date Billing = No');
});
