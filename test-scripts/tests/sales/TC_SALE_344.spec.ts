// TC_SALE_344: Bill date today, back date, future date (e.g. 05-10-2027 is outside books 01-04-2026..31-03-2027), date before FY start
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, boundary, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-14 (D6 open)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Sale BackDate Billing = No (QA Garment as is; checked, not changed)
// Expected:
//   - Sale BackDate Billing = No: back date and dates before the books start -> Back Date Billing Not Allowed; future dates and dates after the books end -> Future Date Billing Not Allowed; today is accepted
// spec-hash: 17c5206a07bcd74d
import { test, expect } from '../../lib/fixtures';

test('Bill date today, back date, future date (e.g. 05-10-2027 is outside books 01-04… → in QA Garment → Sale BackDate Billing = No: back date and dates before the books star…', { tag: ['@TC_SALE_344', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_344', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Sale BackDate Billing = No'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No', { optionalEnv: true });
  // Back date billing off (company setting as is)
  await app.ensureSetting('Sale BackDate Billing = No');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Yesterday (back date)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today-1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Message: Back Date Billing Not Allowed
  await app.waitText('Back Date Billing Not Allowed');
  await app.sleep(1);
  // Cursor stays on the date
  await app.assertVisible('xpath=//input[contains(@class,"mydate") and contains(@id,"txtbillDate")]');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Tomorrow (future date)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today+1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Message: Future Date Billing Not Allowed
  await app.waitText('Future Date Billing Not Allowed');
  await app.sleep(1);
  // Cursor stays on the date
  await app.assertVisible('xpath=//input[contains(@class,"mydate") and contains(@id,"txtbillDate")]');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // 05-10-2027: after the books end (31-03-2027)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '05-10-2027');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Message: Future Date Billing Not Allowed
  await app.waitText('Future Date Billing Not Allowed');
  await app.sleep(1);
  // Cursor stays on the date
  await app.assertVisible('xpath=//input[contains(@class,"mydate") and contains(@id,"txtbillDate")]');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // 31-03-2026: before the books start (01-04-2026)
  await app.fill('xpath=//input[contains(@class,"mydate")]', '31-03-2026');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Message: Back Date Billing Not Allowed
  await app.waitText('Back Date Billing Not Allowed');
  await app.sleep(1);
  // Cursor stays on the date
  await app.assertVisible('xpath=//input[contains(@class,"mydate") and contains(@id,"txtbillDate")]');
  await app.screenshot('TC_SALE_344');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Today
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.sleep(2);
  // Today is accepted
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '{today}');
  // Cursor moves on to the party
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Leave the bill
  await app.press('Alt+h');
  await app.sleep(3);
});
