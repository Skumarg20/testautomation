// TC_CACC_245: GSTR-3B quarterly return type offers quarters 1st [Apr-Jun] to 4th [Jan-Mar]
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, passed
// Preconditions:
//   - Manual steps: GSTR-3B -> Return Type Quarterly
//   - KB: statutory-gst-tds-einvoice.md 4.3 (Report Format only 'Govt. Format GSTR-3B'; months Apr..Mar; quarters 1st [Apr-Jun], 2nd [Jul-Sep], 3rd [Oct-Dec], 4th [Jan-Mar])
// Expected:
//   - Quarter list as listed; choosing 2nd shows 01-07 to 30-09 figures
// spec-hash: ab5548e5c5f33b2f
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B quarterly return type offers quarters 1st [Apr-Jun] to 4th [Jan-Mar] → in QA GST Automobile → Quarter list as listed; choosing 2nd shows 01-07 to 30-09 figures', { tag: ['@TC_CACC_245', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_245', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  await app.waitText('GST RETURN 3B');
  // Return Type Quarterly
  await app.select('#returnType', 'Quarterly', { insideModal: true });
  await app.sleep(1);
  // Quarters
  await app.assertOptions('#filterType', '1st [Apr-Jun] | 2nd [Jul-Sep] | 3rd [Oct-Dec] | 4th [Jan-Mar]');
  await app.select('#filterType', '2nd [Jul-Sep]', { insideModal: true });
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  // Period starts 01-07-2026
  await app.assertText('01-07-2026');
  // and ends 30-09-2026
  await app.assertText('30-09-2026');
  await app.screenshot('TC_CACC_245');
});
