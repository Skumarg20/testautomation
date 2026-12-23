// TC_CACC_074: Internal Audit report opens for a period and lists GST exceptions
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, passed
// Preconditions:
//   - Manual steps: Statutory Report > Misc. GST Reports > Internal Audit
//   - Open question: re-checked KB - jira:MBC-18523/18488 added Inventory Type options to Internal Audit, but the checks performed are not listed.
//   - KB: support:cluster:gst_einvoice:gstr:2; jira:MBC-18523, jira:MBC-18488 (Inventory Type dropdown added) (re-checked)
// Expected:
//   - Report opens for the selected period without error
// spec-hash: e14871c0af1c0db5
import { test, expect } from '../../lib/fixtures';

test('Internal Audit report opens for a period and lists GST exceptions → in QA GST Mobile Trade → Report opens for the selected period without error', { tag: ['@TC_CACC_074', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_074', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open Internal Audit
  await app.clickText('Internal Audit', { exact: true });
  await app.waitText('Internal Audit Report');
  await app.sleep(2);
  // Period This Month
  await app.select('#txtdateType', 'This Month');
  // Inventory Type list
  await app.assertOptions('#user-logType', 'Select Inventory Type | Accounting Transaction | Accounting Sale | Accounting Purchase | Accounting Sale Return | Accounting Purchase Return | Accounting Voucher | Inventory Transaction | Inventory Sales Analysis | Inventory Purchase Analysis | Miscellaneous | GST Correction Data | Deleted Bills | Miscellaneous Item');
  // GST Correction Data
  await app.select('#user-logType', 'GST Correction Data');
  // Submit
  await app.click('xpath=//button[normalize-space()="Submit"]');
  await app.sleep(4);
  await app.assertText('Bill No');
  await app.assertText('Voucher Type');
  await app.assertText('remark');
  // No error
  await app.assertNoText('Error');
  await app.screenshot('TC_CACC_074');
});
