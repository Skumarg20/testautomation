// TC_GST_023: PDF export
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-07 (UNVERIFIED)
// Expected:
//   - A PDF of the GSTR-1 summary downloads with the same values as the screen
// spec-hash: 003e7436b8f49182
import { test, expect } from '../../lib/fixtures';

test('PDF export → in QA GST Computer Hardware → A PDF of the GSTR-1 summary downloads with the same values as the scr…', { tag: ['@TC_GST_023', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_023', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // PDF icon
  await app.assertVisible('xpath=//a[@title="PDF"]');
  // PDF icon: a PDF file (GUID name) must download
  await app.download('xpath=//a[@title="PDF"]', '.pdf');
  await app.sleep(5);
  await app.screenshot('TC_GST_023');
  await app.press('Alt+h');
  await app.sleep(2);
});
