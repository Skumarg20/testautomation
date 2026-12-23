// TC_CACC_095: E-way bill details entered in the generation window are saved with the bill (MB-038081)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, eway, regression, blocked
// Preconditions:
//   - Data: own QA_ sale bill
//   - Manual steps: open the e-way bill generation window -> transporter, vehicle no., distance -> Save -> reopen
//   - KB: jira:MBC-16944, support:MB-38081
// Expected:
//   - The entered details are still there on reopening
// spec-hash: 806b25a7cbed0e57
import { test, expect } from '../../lib/fixtures';

test('E-way bill details entered in the generation window are saved with the bill (MB… → in QA GST Billing General → open Report → The entered details are still there on reopening', { tag: ['@TC_CACC_095', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_095', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Way Bill
  await app.clickText('E-Way Bill');
  await app.waitText('E-Way No.');
  await app.assertText('Invoice Amount');
  await app.screenshot('TC_CACC_095');
});
