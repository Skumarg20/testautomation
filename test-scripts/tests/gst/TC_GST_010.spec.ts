// TC_GST_010: Generate IRN for a pending bill; IRN, Ack No, Ack Date shown; status Uploaded
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-10
// Expected:
//   - NEEDS DECISION (sandbox)
// spec-hash: 3f0f2335055d008a
import { test, expect } from '../../lib/fixtures';

test('Generate IRN for a pending bill; IRN, Ack No, Ack Date shown; status Uploaded → in QA GST Automobile → NEEDS DECISION (sandbox)', { tag: ['@TC_GST_010', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_010', verifiedOn: '2026-11-19', createsData: false });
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
  // Status Pending
  await app.select('#txtDatadropdown', 'Pending');
  // Tick B2B
  await app.click('#b2b');
  // Submit
  await app.click('#submit');
  await app.sleep(4);
  // Pending B2B bill listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Party_Registered"]');
  // Tick the bill of QA_Party_Registered
  await app.click('xpath=//div[contains(@class,"ag-row")][@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]]/@row-index]//span[contains(@class,"ag-selection-checkbox")][not(contains(@class,"ag-hidden"))]');
  // Generate offered (not clicked: submits to the IRP via GSP)
  await app.assertVisible('xpath=//button[normalize-space()=\'Generate\']');
  await app.screenshot('TC_GST_010');
});
