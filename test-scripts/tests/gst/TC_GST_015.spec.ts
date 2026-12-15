// TC_GST_015: Export button downloads the list
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-15
// Expected:
//   - UNVERIFIED
// spec-hash: bc105d59c424e8e0
import { test, expect } from '../../lib/fixtures';

test('Export button downloads the list → in QA GST Mobile Trade → UNVERIFIED', { tag: ['@TC_GST_015', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_015', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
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
  // Period This Year
  await app.select('#txtdateType', 'This Year');
  // Status All
  await app.select('#txtDatadropdown', 'All');
  // Tick B2B
  await app.click('#b2b');
  // Submit
  await app.click('#submit');
  await app.sleep(4);
  // Export button
  await app.assertVisible('#btn-Export');
  // Export downloads the E-Invoice list (file name contains EInvoice)
  await app.download('#btn-Export', 'EInvoice');
  await app.sleep(4);
  // No error message
  await app.assertNotVisible('xpath=//*[contains(@class,"toast") or contains(@class,"notifier")][contains(.,"Error")]');
  await app.screenshot('TC_GST_015');
  await app.press('Alt+H');
  await app.sleep(2);
});
