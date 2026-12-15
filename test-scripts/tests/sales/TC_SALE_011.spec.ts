// TC_SALE_011: Future or back date typed while that billing is off
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-11
//   - Status: QUESTION: no expectation in the original
//   - Settings: Sale Future Date Billing = No; Sale BackDate Billing = No for the test (steps put back Yes)
// Expected:
//   - Future date with Sale Future Date Billing = No: message Future Date Billing Not Allowed
//   - Back date with Sale BackDate Billing = No: message Back Date Billing Not Allowed
// Destructive: yes
// spec-hash: 48a6a94a8da14ee9
import { test, expect } from '../../lib/fixtures';

test('Future or back date typed while that billing is off → in QA Chemist → set Sale Future Date Billing = No → Future date with Sale Future Date Billing = No: message Future Date B…', { tag: ['@TC_SALE_011', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_011', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Sale Future Date Billing = No', 'Sale BackDate Billing = No for the test'] });
  // Precondition: Sale Future Date Billing = No
  await app.ensureSetting('Sale Future Date Billing = No', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = No for the test
  await app.ensureSetting('Sale BackDate Billing = No for the test', { optionalEnv: true });
  await app.ensureSetting('Sale Future Date Billing = No');
  await app.setSetting('Sale BackDate Billing = No');
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Type tomorrow's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '19-11-2026');
  await app.press('Enter');
  // Future date refused
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('TC_SALE_011_future');
  // Type yesterday's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '17-11-2026');
  await app.press('Enter');
  // Back date refused
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_SALE_011_back');
  // Close the bill
  await app.press('Escape');
  // App asks: exit this voucher without saving?
  await app.waitText('without saving');
  // Leave the unsaved bill; back to the dashboard
  await app.clickText('Yes', { insideModal: true });
  // Put the QA company setting back
  await app.setSetting('Sale BackDate Billing = Yes');
});
