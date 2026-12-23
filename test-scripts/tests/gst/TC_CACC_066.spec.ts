// TC_CACC_066: HSN summary shows the tax rate for every HSN including last year's items (MBC-2081)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, hsn, regression, passed
// Preconditions:
//   - KB: jira:MBC-2081 (missing HSN tax rate in GSTR-1 HSN summary)
// Expected:
//   - Every HSN line carries its tax rate
// spec-hash: ef105a79eab04b68
import { test, expect } from '../../lib/fixtures';

test('HSN summary shows the tax rate for every HSN including last year\'s items (MBC-2… → in QA GST Mobile Trade → Every HSN line carries its tax rate', { tag: ['@TC_CACC_066', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_066', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // GST Summary
  await app.click('xpath=//button[normalize-space()="GST Summary"]');
  await app.waitText('HSN Summary');
  await app.clickText('HSN Summary', { insideModal: true });
  await app.waitText('HSN/SAC Summary');
  await app.sleep(2);
  // HSN 12345678 line at 5.00%
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="HSN"][normalize-space()="12345678"]][.//div[@col-id="Rate"][normalize-space()="5.00"]]');
  // HSN 12345678 line at 12.00%
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="HSN"][normalize-space()="12345678"]][.//div[@col-id="Rate"][normalize-space()="12.00"]]');
  await app.screenshot('TC_CACC_066');
});
