// TC_CACC_246: GSTR-2B reconcile modal offers GSTN Portal, Manual Upload and Saved Report
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, passed
// Preconditions:
//   - Manual steps: Statutory Report > GSTR-2B Reconciliation (route /report/gstr2reconciliation/gstr2b)
//   - KB: statutory-gst-tds-einvoice.md 4.4 (Upload Method GSTN Portal / Manual Upload / Saved Report; Return Type Monthly / Quarterly)
// Expected:
//   - Modal opens on entry with the three upload methods; choose Manual Upload for tests (never fetch from GSTN in tests)
// spec-hash: 1fbde119418e174d
import { test, expect } from '../../lib/fixtures';

test('GSTR-2B reconcile modal offers GSTN Portal, Manual Upload and Saved Report → in QA GST Chemist → open Report → Modal opens on entry with the three upload methods; choose Manual Upl…', { tag: ['@TC_CACC_246', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_246', verifiedOn: '2026-11-18', createsData: false });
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
  // Three upload methods (the first label shows a translation key)
  await app.assertOptions('#importType', 'gstr2reconcile.GSTN Portal | Manual Upload | Saved Report');
  // Manual Upload is selected (never fetch from GSTN in tests)
  await app.assertValue('#importType', 'Manual Upload');
  await app.assertOptions('#filterType', 'Monthly | Quarterly');
  await app.assertOptions('#returnType', 'B2B | CDNR');
  await app.screenshot('TC_CACC_246');
  await app.clickText('Cancel', { insideModal: true });
  await app.sleep(2);
});
