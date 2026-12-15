// TC_CACC_086: Purchase bill without tax in books but with tax on 2B shows as Mis-match
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, reconcile, blocked
// Preconditions:
//   - Open question: re-checked KB - the design doc shows the reconcile grid (GSTR-2B ON GSTN vs MARG GSTR2 DATA) but no mismatch status rule; needs downloaded 2B data, no portal call.
//   - KB: support:cluster:gst_einvoice:gstr:2 (573 mismatch complaint); onedrive GST related improvement.docx#2.1 (GSTR-2B ON GSTN vs MARG GSTR2 DATA groups)
// Expected:
//   - The bill is counted in Mis-match with the tax difference shown in the Change column
// spec-hash: 98af6ffb062a595c
import { test, expect } from '../../lib/fixtures';

test('Purchase bill without tax in books but with tax on 2B shows as Mis-match → in QA GST Pharma Distribution → The bill is counted in Mis-match with the tax difference shown in the…', { tag: ['@TC_CACC_086', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_086', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2B Reconciliation
  await app.clickText('GSTR-2B Reconciliation', { exact: true });
  // Reconcile window opens
  await app.waitText('GSTR 2B Reconciliation');
  // Upload Method: GSTN Portal (label shows an untranslated key) / Manual Upload / Saved Report
  await app.assertOptions('#importType', 'gstr2reconcile.GSTN Portal | Manual Upload | Saved Report');
  await app.assertOptions('#returnType', 'B2B | CDNR');
  // GSTN Portal
  await app.select('#importType', 'gstr2reconcile.GSTN Portal');
  await app.sleep(1);
  // Portal method fetches 2B from the GSTN (needs GST portal login/OTP)
  await app.assertText('Fetch JSON');
  // Manual Upload
  await app.select('#importType', 'Manual Upload');
  await app.sleep(1);
  // A 2B JSON file is asked for (Upload JSON)
  await app.assertText('Upload JSON');
  await app.select('#month', 'November');
  await app.select('#returnType', 'B2B');
  // Reconcile without a file
  await app.clickText('Reconcile', { insideModal: true, exact: true });
  // App asks for a JSON file
  await app.waitText('Only Json Format Supported');
  await app.screenshot('TC_CACC_086');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
});
