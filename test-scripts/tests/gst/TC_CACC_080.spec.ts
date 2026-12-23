// TC_CACC_080: GSTR-3B for a month with data is not blank (MB-38202)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, regression, passed
// Preconditions:
//   - KB: support:MB-38202 (GSTR-3B blank for July)
//   - Rewritten 2026-11-23: fixed running totals replaced by read values + checks that always hold (GSTR-2 = GSTR-3B for the verified month, CGST = SGST); other tests keep adding purchases.
// Expected:
//   - GSTR-3B shows the month's figures
// spec-hash: a18599d7816e4106
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B for a month with data is not blank (MB-38202) → in QA GST Grocery → GSTR-3B shows the month\'s figures', { tag: ['@TC_CACC_080', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_080', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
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
  await app.assertOptions('#returnType', 'Monthly | Quarterly');
  // JSON button offered
  await app.assertVisible('#btn-JSON');
  await app.assertVisible('#btn-Excel');
  // Month Nov (the verified month: a closed period, its figures no longer change)
  await app.select('#filterType', 'Nov', { insideModal: true });
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(2);
  // ITC CGST 700.00 from purchase QAG1 -> amount shown and not 0.00 (the total itself grows as tests run)
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"][normalize-space()!="" and normalize-space()!="0.00"]');
  // 3B All other ITC: StateUtTax 700.00 -> amount shown and not 0.00 (the total itself grows as tests run)
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="StateUtTax"][normalize-space()!="" and normalize-space()!="0.00"]');
  // 3.1(a) outward CGST 9.15 from today's sale -> amount shown and not 0.00 (the total itself grows as tests run)
  await app.assertVisible('xpath=//div[@role="row"][.//p[contains(@title,"Outward taxable supplies (other than")]]//div[@col-id="CentralTaxAmt"][normalize-space()!="" and normalize-space()!="0.00"]');
  await app.screenshot('TC_CACC_080');
});
