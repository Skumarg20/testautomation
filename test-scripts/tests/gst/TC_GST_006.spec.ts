// TC_GST_006: Period filter: This Year fills 01-04-2026..31-03-2027 and Custom enables dates
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-06
// Expected:
//   - Period This Year fills 01-04-2026..31-03-2027 (dates locked); Custom enables From and To
// spec-hash: 7d8fdb70562e202a
import { test, expect } from '../../lib/fixtures';

test('Period filter: This Year fills 01-04-2026..31-03-2027 and Custom enables dates → in QA GST Pharma Distribution → Period This Year fills 01-04-2026..31-03-2027 (dates locked); Custom…', { tag: ['@TC_GST_006', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_006', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open E-Invoice
  await app.clickText('E-Invoice', { exact: true });
  await app.waitText('E-Invoice Summary');
  // Today: From is locked
  await app.assertDisabled('#txtfromDate');
  await app.assertDisabled('#txttoDate');
  // Period This Year
  await app.select('#txtdateType', 'This Year');
  await app.sleep(1);
  // From = start of the financial year 01-04-2026
  await app.assertValue('#txtfromDate', '01-04-2026');
  // To = end of the financial year 31-03-2027
  await app.assertValue('#txttoDate', '31-03-2027');
  // Dates stay locked for This Year
  await app.assertDisabled('#txtfromDate');
  // Period Custom
  await app.select('#txtdateType', 'Custom');
  await app.sleep(1);
  // Custom enables From
  await app.assertEnabled('#txtfromDate');
  // Custom enables To
  await app.assertEnabled('#txttoDate');
  await app.screenshot('TC_GST_006');
});
