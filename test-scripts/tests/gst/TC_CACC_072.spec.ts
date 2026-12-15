// TC_CACC_072: Statutory Report tab lists all GST reports
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, navigation, passed
// Preconditions:
//   - Manual steps: Report > Statutory Report tab
//   - KB: e2e_scripts gst-report.md Live facts
// Expected:
//   - E-Way Bill, E-Invoice, GSTR-1, GSTR-2, GSTR-3B, GSTR-2B Reconciliation, GSTR-2A Reconciliation, GSTR-9 (Annual), Internal Audit, GST Tax Register are listed and each opens
// spec-hash: 26b99a11eb19e9f5
import { test, expect } from '../../lib/fixtures';

test('Statutory Report tab lists all GST reports → in QA GST Grocery → E-Way Bill, E-Invoice, GSTR-1, GSTR-2, GSTR-3B, GSTR-2B Reconciliatio…', { tag: ['@TC_CACC_072', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_072', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Listed: E-Way Bill
  await app.assertVisible('xpath=//*[normalize-space(text())="E-Way Bill"]');
  // Listed: E-Invoice
  await app.assertVisible('xpath=//*[normalize-space(text())="E-Invoice"]');
  // Listed: GSTR-1
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-1"]');
  // Listed: GSTR-2
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-2"]');
  // Listed: GSTR-3B
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-3B"]');
  // Listed: GSTR-2B Reconciliation
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-2B Reconciliation"]');
  // Listed: GSTR-2A Reconciliation
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-2A Reconciliation"]');
  // Listed: GSTR-9 (Annual)
  await app.assertVisible('xpath=//*[normalize-space(text())="GSTR-9 (Annual)"]');
  // Listed: Internal Audit
  await app.assertVisible('xpath=//*[normalize-space(text())="Internal Audit"]');
  // Listed: GST Tax Register
  await app.assertVisible('xpath=//*[normalize-space(text())="GST Tax Register"]');
  await app.screenshot('TC_CACC_072');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open E-Way Bill
  await app.clickText('E-Way Bill', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_E-Way_Bill');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open E-Invoice
  await app.clickText('E-Invoice', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_E-Invoice');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-1');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2
  await app.clickText('GSTR-2', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-2');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-3B');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2B Reconciliation
  await app.clickText('GSTR-2B Reconciliation', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-2B_Reconciliation');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2A Reconciliation
  await app.clickText('GSTR-2A Reconciliation', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-2A_Reconciliation');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-9 (Annual)
  await app.clickText('GSTR-9 (Annual)', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GSTR-9_Annual');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open Internal Audit
  await app.clickText('Internal Audit', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_Internal_Audit');
  await app.press('Escape');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GST Tax Register
  await app.clickText('GST Tax Register', { exact: true });
  await app.sleep(4);
  await app.screenshot('TC_CACC_072_GST_Tax_Register');
});
