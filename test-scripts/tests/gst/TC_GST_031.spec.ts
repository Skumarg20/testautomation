// TC_GST_031: Invalid date text in #fromDateFilter
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-15 (question)
// Expected:
//   - The date mask accepts digits only; letters cannot be typed; an incomplete date is completed (09-09-____ -> 09-09-2026) and used without a message
// spec-hash: 45cddb62bd4576b4
import { test, expect } from '../../lib/fixtures';

test('Invalid date text in #fromDateFilter → in QA GST Automobile → The date mask accepts digits only; letters cannot be typed; an incomp…', { tag: ['@TC_GST_031', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_031', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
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
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.click('input#fromDateFilter', { insideModal: true });
  await app.press('Control+A');
  // Type 99-99-abcd
  await app.press('9');
  await app.press('9');
  await app.press('-');
  await app.press('9');
  await app.press('9');
  await app.press('-');
  await app.press('a');
  await app.press('b');
  await app.press('c');
  await app.press('d');
  // Mask keeps digits only (dd 09, mm 09); letters are refused
  await app.assertValue('input#fromDateFilter', '09-09-____');
  // Ok
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // The incomplete date is taken as 09-09-2026 (no message)
  await app.assertText('GSTR-1 09-09-2026 to');
  await app.screenshot('TC_GST_031');
});
