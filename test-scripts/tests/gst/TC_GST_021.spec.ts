// TC_GST_021: GSTR-3B opens and offers JSON
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-05 (LIVE partial)
// Expected:
//   - JSON button present; content UNVERIFIED
// spec-hash: 100c419f5eac01d6
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B opens and offers JSON → in QA GST Grocery → JSON button present; content UNVERIFIED', { tag: ['@TC_GST_021', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_021', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  await app.assertOptions('#returnType', 'Monthly | Quarterly');
  // JSON button offered
  await app.assertVisible('#btn-JSON');
  await app.assertVisible('#btn-Excel');
  await app.screenshot('TC_GST_021');
  // Cancel
  await app.click('#btn-Cancel', { insideModal: true });
});
