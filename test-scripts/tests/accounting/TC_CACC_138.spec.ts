// TC_CACC_138: Double entry voucher with an empty date shows 'Date is mandatory'
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal (double entry) -> clear the date -> fill lines -> Save
//   - KB: voucher-flow.md 6.1 step 2
// Expected:
//   - 'Date is mandatory' and the voucher is not saved
// Destructive: yes
// spec-hash: 38b66c95bfb9c4aa
import { test, expect } from '../../lib/fixtures';

test('Double entry voucher with an empty date shows \'Date is mandatory\' → in QA Billing General → save → \'Date is mandatory\' and the voucher is not saved', { tag: ['@TC_CACC_138', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_138', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
  // Clear the date
  await app.press('Backspace', { target: 'input[id^="txtEntryDate"]' });
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.sleep(1.5);
  // Save with empty date
  await app.press('F10');
  await app.waitText('Date is mandatory');
  await app.screenshot('TC_CACC_138');
  // No print popup: not saved
  await app.assertNoText('Select Format');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
});
