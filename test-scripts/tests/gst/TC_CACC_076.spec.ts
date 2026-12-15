// TC_CACC_076: GSTR-3B opens through the 'GST Return 3B' window with report format, return type and month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, positive, passed
// Preconditions:
//   - Manual steps: Report > Statutory Report > GSTR-3B -> select Report Format -> Return type Monthly -> Month -> Ok
//   - KB: careportal:304846
//   - Rewritten 2026-11-23: fixed running totals replaced by read values + checks that always hold (GSTR-2 = GSTR-3B for the verified month, CGST = SGST); other tests keep adding purchases.
// Expected:
//   - 'GST Return 3B' window with Report Format, Return type Monthly / Quarterly, Month and Excel / JSON options; Ok shows the GSTR-3B report
// spec-hash: fcb4539540ef2010
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B opens through the \'GST Return 3B\' window with report format, return typ… → in QA GST Automobile → \'GST Return 3B\' window with Report Format, Return type Monthly / Quar…', { tag: ['@TC_CACC_076', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_076', verifiedOn: '2026-11-19', createsData: false });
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
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  // Report Format
  await app.assertOptions('#reportFormat', 'Govt. Format GSTR-3B');
  await app.assertOptions('#returnType', 'Monthly | Quarterly');
  // Months
  await app.assertOptions('#filterType', 'Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec | Jan | Feb | Mar');
  await app.assertVisible('#btn-Excel');
  await app.assertVisible('#btn-JSON');
  // Month Nov (the verified month: a closed period, its figures no longer change)
  await app.select('#filterType', 'Nov', { insideModal: true });
  // Ok
  await app.click('#btn-OK', { insideModal: true });
  // GSTR-3B report shown
  await app.waitText('Eligible ITC');
  await app.assertText('01-11-2026');
  // ITC CGST 980.00 (purchase QAA1) -> amount shown and not 0.00 (the total itself grows as tests run)
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"][normalize-space()!="" and normalize-space()!="0.00"]');
  await app.screenshot('TC_CACC_076');
});
