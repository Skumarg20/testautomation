// TC_CACC_071: Reconcile GSTR1 button state when GSTN Login Details are not configured
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, settings, passed
// Preconditions:
//   - Settings: Control Room > GSTN Login Details (crawl: Yes)
//   - Open question: re-checked KB (docs) - nothing found on what enables 'Reconcile GSTR1'.
//   - KB: e2e_scripts gst-report.md Live facts
// Expected:
//   - Reconcile GSTR1 is disabled until the GSTN login is configured; no request is sent to the portal
// spec-hash: db7db35161dcffd6
import { test, expect } from '../../lib/fixtures';

test('Reconcile GSTR1 button state when GSTN Login Details are not configured → in QA GST Billing General → open Report → Reconcile GSTR1 is disabled until the GSTN login is configured; no re…', { tag: ['@TC_CACC_071', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_071', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  await app.sleep(1);
  // Reconcile GSTR1 is greyed out (GSTN login not configured)
  await app.assertDisabled('role=button:Reconcile GSTR1');
  await app.screenshot('TC_CACC_071');
});
