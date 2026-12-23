// TC_CSAL_001: New sale bill date different from today shows 'Date is not matching with your Computer Date'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, validation, date, passed
// Preconditions:
//   - Settings: Control Room > Sale BackDate Billing = Yes (so the date itself is allowed)
//   - Manual steps: Sale > Bill > Create (F2) -> change bill date to yesterday -> press Enter on the date
//   - KB: sales-purchase/13-configuration-and-number-series.md 2.2 (global.ts:19041, S:1912-1914)
// Expected:
//   - Message Date Is Not Matching With Your Computer Date is shown (toast) on Enter in the date of a new bill
//   - Focus continues to the next field (Party: Select Party window opens); the back date is kept; nothing is saved
// Destructive: yes
// spec-hash: b2a6d6972b052cf3
import { test, expect } from '../../lib/fixtures';

test('New sale bill date different from today shows \'Date is not matching with your C… → in QA Mobile Trade → Message Date Is Not Matching With Your Computer Date is shown (toast)…', { tag: ['@TC_CSAL_001', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_001', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale BackDate Billing = Yes'] });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  // Back-dated sale bills allowed (was No)
  await app.setSetting('Sale BackDate Billing = Yes');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Bill Date field
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a');
  // Change the date to yesterday
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today-1}');
  // Enter on the date
  await app.press('Enter');
  // Message (toast) 'Date Is Not Matching With Your Computer Date' (new bill)
  await app.waitText('Date Is Not Matching With Your Computer Date');
  // Focus continues: the next field (Party) opens its Select Party window
  await app.waitText('Select Party', { note: 'Focus continues: the next field (Party) opens its Select Party window' });
  await app.screenshot('TC_CSAL_001');
  // Close Select Party
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1.5);
  // The back date is kept (Sale BackDate Billing = Yes)
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '{today-1}');
  // Close without saving
  await app.closeForm();
  // Back to No (as found)
  await app.setSetting('Sale BackDate Billing = No');
});
