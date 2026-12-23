// TC_SALE_009: Save a back-dated bill when back billing is on
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-09
//   - Status: Ported, asserts print preview
//   - Setting: Sale BackDate Billing = Yes
//   - Cash bills need a patient: CASH Patient (brings CASH Doctor)
// Expected:
//   - With Sale BackDate Billing = Yes a back date is accepted
//   - The back-dated bill saves (Sale Bill Saved Successfully!) and the print popup with Preview appears
// Destructive: yes
// spec-hash: d910687e56fda2b4
import { test, expect } from '../../lib/fixtures';

test('Save a back-dated bill when back billing is on → in QA Chemist → set Sale BackDate Billing = Yes → open Sale Bill → save → With Sale BackDate Billing = Yes a back date is accepted', { tag: ['@TC_SALE_009', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_009', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Sale BackDate Billing = Yes'] });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  await app.ensureSetting('Sale BackDate Billing = Yes');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Type yesterday's date (back date)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '17-11-2026');
  await app.press('Enter');
  // Back date accepted
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '17-11-2026');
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
  // Patient Name (required for a cash bill)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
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
  await app.screenshot('TC_SALE_009');
});
