// TC_GST_004: Status Uploaded / Cancelled
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-04 (LIVE)
// Expected:
//   - Not-uploaded bill is not listed
// spec-hash: aa6ebcb8a23839ed
import { test, expect } from '../../lib/fixtures';

test('Status Uploaded / Cancelled → in QA GST Automobile → Not-uploaded bill is not listed', { tag: ['@TC_GST_004', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_004', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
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
  // All: today's B2B bills of QA_Party_Registered listed (pending)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  // Status Uploaded
  await app.select('#txtDatadropdown', 'Uploaded');
  await app.click('#submit');
  await app.sleep(4);
  // Uploaded: the not-uploaded bills are not listed
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  // Status Cancelled
  await app.select('#txtDatadropdown', 'Cancelled');
  await app.click('#submit');
  await app.sleep(4);
  // Cancelled: not listed
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  await app.screenshot('TC_GST_004');
});
