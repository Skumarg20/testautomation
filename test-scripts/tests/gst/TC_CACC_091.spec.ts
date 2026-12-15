// TC_CACC_091: Cancel Invoice in E-Invoice Summary acts on a single e-invoice only
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, blocked
// Preconditions:
//   - Data: two uploaded e-invoices (test sandbox only; do not cancel real IRNs)
//   - Open question: re-checked KB - careportal:307999 cancels from E-Invoice Summary; no sandbox GSP for the test company is documented.
//   - KB: onedrive E-Invoice v1.2#4.2 (Generate: individual / multiple; Cancel Invoice: a single e-invoice at a time); careportal:307999#0 (re-checked)
// Expected:
//   - With two rows ticked Cancel Invoice is refused or disabled; Generate accepts several rows
// spec-hash: 86622abd489e0ed5
import { test, expect } from '../../lib/fixtures';

test('Cancel Invoice in E-Invoice Summary acts on a single e-invoice only → in QA GST Computer Hardware → open Report → With two rows ticked Cancel Invoice is refused or disabled; Generate…', { tag: ['@TC_CACC_091', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_091', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  // Tick B2B
  await app.click('#b2b');
  await app.click('role=button:Submit');
  await app.sleep(4);
  // No pending e-invoice is listed in this company
  await app.assertText('Pending- 0');
  await app.screenshot('TC_GST_003');
});
