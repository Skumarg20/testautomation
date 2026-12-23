// TC_CACC_070: IFF dialog offers Monthly / Quarterly return type with month list
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, passed
// Preconditions:
//   - Manual steps: GSTR-1 -> IFF
//   - KB: e2e_scripts gst-report.md Live facts ('GSTR 1: IFF Facility' dialog)
// Expected:
//   - Dialog 'GSTR 1: IFF Facility' with Return Type Monthly/Quarterly, Month Apr..Mar, buttons Excel, JSON, Cancel; Cancel closes without download
// spec-hash: 4feef2c946592c5f
import { test, expect } from '../../lib/fixtures';

test('IFF dialog offers Monthly / Quarterly return type with month list → in QA GST Pharma Distribution → go to /report/gst/gstr1 → Dialog \'GSTR 1: IFF Facility\' with Return Type Monthly/Quarterly, Mon…', { tag: ['@TC_CACC_070', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_070', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Report > Statutory Report > GSTR-1
  await app.goto('/report/gst/gstr1');
  await app.waitText('B2B Invoices');
  // IFF button
  await app.click('xpath=//button[normalize-space()="IFF"]');
  // IFF dialog
  await app.waitText('GSTR 1: IFF Facility');
  // Return Type Monthly / Quarterly
  await app.assertOptions('#returnType', 'Monthly | Quarterly');
  // Month list Apr..Mar
  await app.assertOptions('#filterType', 'Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec | Jan | Feb | Mar');
  await app.assertVisible('#btn-Excel');
  await app.assertVisible('#btn-JSON');
  await app.assertVisible('#btn-Cancel');
  await app.screenshot('TC_CACC_070');
  // Cancel
  await app.click('#btn-Cancel', { insideModal: true });
  // Dialog closed, nothing downloaded
  await app.assertNoText('GSTR 1: IFF Facility');
  // Back on GSTR-1
  await app.assertVisible('xpath=//button[normalize-space()="IFF"]');
});
