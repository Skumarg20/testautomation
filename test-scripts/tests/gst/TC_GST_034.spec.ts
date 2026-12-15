// TC_GST_034: Role without report rights opens the URL
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-18 (skip with reason)
// Expected:
//   - UNVERIFIED, no role accounts (D10)
// spec-hash: 1f50029b607164ac
import { test, expect } from '../../lib/fixtures';

test('Role without report rights opens the URL → in QA GST Billing General → open Report → UNVERIFIED, no role accounts (D10)', { tag: ['@TC_GST_034', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_034', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  await app.assertText('Reconcile GSTR1');
  await app.screenshot('TC_GST_034');
});
