// TC_GST_029: Period spanning FY end (To after 31-03-2027), or before 01-04-2026
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, boundary, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-13 (D6-like question)
// Expected:
//   - A To date after 31-03-2027 is refused with Please Select Valid To Date! and the Date Filter stays open
// spec-hash: e48559bec01bbc8d
import { test, expect } from '../../lib/fixtures';

test('Period spanning FY end (To after 31-03-2027), or before 01-04-2026 → in QA GST Mobile Trade → A To date after 31-03-2027 is refused with Please Select Valid To Dat…', { tag: ['@TC_GST_029', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_029', verifiedOn: '2026-11-19', createsData: false });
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
  await app.fill('input#fromDateFilter', '01-11-2026', { insideModal: true });
  // To after the FY end 31-03-2027
  await app.fill('input#toDateFilter', '15-04-2027', { insideModal: true });
  await app.click('#btn-Ok', { insideModal: true });
  // Refused: 'Please Select Valid To Date!'
  await app.waitText('Please Select Valid To Date', { note: 'Refused: \'Please Select Valid To Date!\'' });
  // Date Filter stays open
  await app.assertVisible('input#toDateFilter');
  await app.screenshot('TC_GST_029');
  await app.press('Escape');
});
