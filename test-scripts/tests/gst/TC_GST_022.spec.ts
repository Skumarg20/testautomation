// TC_GST_022: IFF dialog Monthly/Quarterly, Excel and JSON options
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-06 (LIVE partial)
// Expected:
//   - Dialog fields as listed; downloads UNVERIFIED
// spec-hash: fb6293522f7ba31f
import { test, expect } from '../../lib/fixtures';

test('IFF dialog Monthly/Quarterly, Excel and JSON options → in QA GST Mobile Trade → go to /report/gst/gstr1 → Dialog fields as listed; downloads UNVERIFIED', { tag: ['@TC_GST_022', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_022', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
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
  await app.screenshot('TC_GST_022');
  // Cancel
  await app.click('#btn-Cancel', { insideModal: true });
  // Dialog closed, nothing downloaded
  await app.assertNoText('GSTR 1: IFF Facility');
  // Back on GSTR-1
  await app.assertVisible('xpath=//button[normalize-space()="IFF"]');
});
