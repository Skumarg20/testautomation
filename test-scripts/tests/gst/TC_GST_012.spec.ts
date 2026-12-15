// TC_GST_012: Generate again for an uploaded bill: "Duplicate IRN"; Get IRN recovers details
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-12
// Expected:
//   - NEEDS DECISION
// spec-hash: 26c6410e52b9294a
import { test, expect } from '../../lib/fixtures';

test('Generate again for an uploaded bill: "Duplicate IRN"; Get IRN recovers details → in QA GST Pharma Distribution → NEEDS DECISION', { tag: ['@TC_GST_012', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_012', verifiedOn: '2026-11-18', createsData: false });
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
  // Period This Year
  await app.select('#txtdateType', 'This Year');
  // Status All
  await app.select('#txtDatadropdown', 'All');
  // Tick B2B
  await app.click('#b2b');
  // Submit
  await app.click('#submit');
  await app.sleep(4);
  // Pending B2B bill of QA_Party_Registered
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  await app.assertText('Pending- 1');
  // Tick the bill of QA_Party_Registered
  await app.click('xpath=//div[contains(@class,"ag-row")][@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]]/@row-index]//span[contains(@class,"ag-selection-checkbox")][not(contains(@class,"ag-hidden"))]');
  // Generate offered (not clicked: it submits to the IRP)
  await app.assertVisible('xpath=//button[normalize-space()=\'Generate\']');
  // Get IRN offered (not clicked)
  await app.assertVisible('xpath=//button[normalize-space()=\'Get IRN\']');
  await app.screenshot('TC_GST_012');
});
