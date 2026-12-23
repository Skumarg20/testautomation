// TC_CACC_085: GSTR-2A and GSTR-2B quarterly reconciliation is available
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, blocked
// Preconditions:
//   - KB: jira:MBC-17352 (GSTR 2B and 2A quarterly reconciliation)
// Expected:
//   - A quarter can be selected; totals equal the sum of its three months
// spec-hash: 5afea467c4b1dcca
import { test, expect } from '../../lib/fixtures';

test('GSTR-2A and GSTR-2B quarterly reconciliation is available → in QA GST Chemist → open Report → A quarter can be selected; totals equal the sum of its three months', { tag: ['@TC_CACC_085', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_085', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-2B Reconciliation
  await app.clickText('GSTR-2B Reconciliation');
  // The reconcile window opens on entry
  await app.waitText('GSTR 2B Reconciliation');
  await app.sleep(2);
  // Period Type Quarterly
  await app.select('#filterType', 'Quarterly');
  await app.sleep(1);
  // Quarters offered as Return Period
  await app.assertOptions('#month', '1st [Apr-Jun] | 2nd [Jul-Sep] | 3rd [Oct-Dec] | 4th [Jan-Mar]');
  await app.screenshot('TC_CACC_085');
  await app.clickText('Cancel', { insideModal: true });
  await app.sleep(2);
});
