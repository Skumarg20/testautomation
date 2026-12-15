// TC_CACC_113: M.R Required In Receipt = Yes shows the M.R. box and picker in receipt
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > M.R Required In Receipt? = Yes (setting 4403; crawl: Yes on chemist)
//   - KB: voucher-flow.md section 11 (CR 4403 MR box and picker)
// Expected:
//   - Receipt shows an M.R. field with a picker; with No the field is not shown
// Destructive: yes
// spec-hash: efc90641f53c7074
import { test, expect } from '../../lib/fixtures';

test('M.R Required In Receipt = Yes shows the M.R. box and picker in receipt → in QA Chemist → set M.R Required In Receipt? = Yes → Receipt shows an M.R. field with a picker; with No the field is not s…', { tag: ['@TC_CACC_113', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_113', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['M.R Required In Receipt? = Yes'] });
  // Precondition: M.R Required In Receipt? = Yes
  await app.ensureSetting('M.R Required In Receipt? = Yes', { optionalEnv: true });
  await app.setSetting('M.R Required In Receipt? = Yes');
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
  await app.waitText('M.R');
  // M.R box shown
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.click('[formcontrolname="mrName"]');
  await app.press('Space', { target: '[formcontrolname="mrName"]', optional: true });
  await app.sleep(1.5);
  await app.clickText('QA_MR_1', { optional: true, insideModal: true });
  await app.screenshot('TC_CACC_113_yes');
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
  await app.setSetting('M.R Required In Receipt? = No');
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
  // M.R box hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CACC_113_no');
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
