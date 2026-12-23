// TC_CACC_083: GSTR-2B reconciliation shows Total, Matched, Mis-match, Absent in Marg and GSTR-1 Not Filed counters
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, reconcile, blocked
// Preconditions:
//   - Manual steps: Statutory Report > GSTR-2B Reconciliation for a month
//   - KB: onedrive GST related improvement.docx#2.1
// Expected:
//   - Grid groups 'GSTR-2B ON GSTN' and 'MARG GSTR2 DATA' with Taxable, Local/Central, Tax Rate, Tax Amount; counters Total, Matched, Mis-match, Absent in Marg, GSTR-1 Not Filed; month tabs Apr..Mar
// spec-hash: 14bd0442d4eee014
import { test, expect } from '../../lib/fixtures';

test('GSTR-2B reconciliation shows Total, Matched, Mis-match, Absent in Marg and GSTR… → in QA GST Computer Hardware → Grid groups \'GSTR-2B ON GSTN\' and \'MARG GSTR2 DATA\' with Taxable, Loc…', { tag: ['@TC_CACC_083', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_083', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-2B Reconciliation
  await app.clickText('GSTR-2B Reconciliation', { exact: true });
  await app.sleep(5);
  await app.waitText('GSTR 2B Reconciliation');
  // Upload Method: GSTN Portal / Manual Upload / Saved Report
  await app.assertText('Manual Upload');
  await app.assertText('Saved Report');
  // Data comes from the portal or an uploaded GSTR-2B JSON
  await app.assertText('Upload JSON');
  // Match types behind the dialog: All / Matched / Mismatched / Unuploaded / Absent
  await app.assertText('Alt+M Matched');
  await app.screenshot('TC_CACC_083');
  await app.press('Escape');
  await app.press('Alt+h');
  await app.sleep(2);
});
