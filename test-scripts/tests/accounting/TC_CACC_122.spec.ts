// TC_CACC_122: Is double entry required = Yes shows the Single / Double entry choice in vouchers
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Is double entry required = Yes; then No
//   - KB: voucher-flow.md section 11 (CR 4071 shows the single/double radio), careportal:308705
// Expected:
//   - With Yes, Payment / Receipt (+) ask Single Entry or Double Entry; with No the choice is not shown
// Destructive: yes
// spec-hash: bb4d74bd1e554b34
import { test, expect } from '../../lib/fixtures';

test('Is double entry required = Yes shows the Single / Double entry choice in vouche… → in QA Billing General → With Yes, Payment / Receipt (+) ask Single Entry or Double Entry; wit…', { tag: ['@TC_CACC_122', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_122', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Is double entry required = Yes'] });
  // Precondition: Is double entry required = Yes
  await app.ensureSetting('Is double entry required = Yes', { optionalEnv: true });
  await app.setSetting('Is double entry required = Yes');
  await app.ensureSetting('Is double entry required = Yes');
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
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  // The list opens first
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  await app.waitText('Single Entry');
  await app.waitText('Double Entry');
  await app.screenshot('TC_CACC_122_yes_Payment');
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
  // Accounting Trans. > Receipt
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]');
  // The list opens first
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Receipt Voucher');
  await app.sleep(2);
  await app.waitText('Single Entry');
  await app.waitText('Double Entry');
  await app.screenshot('TC_CACC_122_yes_Receipt');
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
  await app.setSetting('Is double entry required = No');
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
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  // The list opens first
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  await app.assertNoText('Double Entry');
  await app.screenshot('TC_CACC_122_no_Payment');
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
  // Accounting Trans. > Receipt
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]');
  // The list opens first
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Receipt Voucher');
  await app.sleep(2);
  await app.assertNoText('Double Entry');
  await app.screenshot('TC_CACC_122_no_Receipt');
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
