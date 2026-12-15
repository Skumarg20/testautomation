// TC_SALE_201: Check bill date should be managed by setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-004 (Sale checklist row 4)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Control Room > Sale BackDate Billing (No as found; switched to Yes and back to No in the steps)
// Expected:
//   - Sale BackDate Billing = No: a back date cannot be used (cursor stays on Date)
//   - Sale BackDate Billing = Yes: a back date is accepted and the bill moves on to the party
// Destructive: yes
// spec-hash: d33c96b7ba18d760
import { test, expect } from '../../lib/fixtures';

test('Check bill date should be managed by setting → in QA Mobile Trade → go to /dashboard → set Sale BackDate Billing = No → Sale BackDate Billing = No: a back date cannot be used (cursor stays…', { tag: ['@TC_SALE_201', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_201', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Back-dated sale bills not allowed (as found)
  await app.setSetting('Sale BackDate Billing = No');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close the Select Party window
  await app.press('Escape', { note: 'Close the Select Party window' });
  await app.sleep(1);
  // New bill date defaults to today
  await app.assertValue('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]', '{today}');
  // Bill date
  await app.click('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]');
  await app.press('Control+a');
  // Type yesterday's date
  await app.fill('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.press('Enter');
  await app.sleep(2.5);
  // Date field still there
  await app.assertVisible('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")][1]/self::input[contains(@id,\'txtbillDate\')]');
  // BackDate = No: Enter on yesterday's date does not move on to the party (Select Party does not open)
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(normalize-space(.),"Select Party")]', { note: 'BackDate = No: Enter on yesterday\'s date does not move on to the party (Select Party does not open)' });
  await app.screenshot('TC_SALE_201_no');
  // Close without saving
  await app.closeForm();
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Allow back-dated sale bills
  await app.setSetting('Sale BackDate Billing = Yes');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close the Select Party window
  await app.press('Escape', { note: 'Close the Select Party window' });
  await app.sleep(1);
  // New bill date defaults to today
  await app.assertValue('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]', '{today}');
  // Bill date
  await app.click('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]');
  await app.press('Control+a');
  // Type yesterday's date
  await app.fill('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.press('Enter');
  await app.sleep(2.5);
  // BackDate = Yes: yesterday's date is accepted and Enter moves on to the party
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1);
  // Bill keeps yesterday's date
  await app.assertValue('xpath=//input[contains(@class,"mat-datepicker-input") and starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.screenshot('TC_SALE_201');
  // Close without saving
  await app.closeForm();
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Back to No (as found)
  await app.setSetting('Sale BackDate Billing = No');
});
