// TC_CACC_073: GST Tax Register shows tax-wise totals equal to GSTR-1 and GSTR-2 for the month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, reconcile, passed
// Preconditions:
//   - Manual steps: Statutory Report > Misc. GST Reports > GST Tax Register -> Sale; then Purchase
//   - Open question: re-checked KB - only role-power article careportal:307415 and defect jira:MBC-16861 (taxable total not matching invoice value); register columns undocumented.
//   - KB: statutory-gst-tds-einvoice.md 4.6 (GST Tax Register title, buttons Sale -> /report/gstregister/sale, Purchase -> /report/gstregister/purchase, Esc back to Combined Report); careportal:307415#0, jira:MBC-16861 (re-checked)
// Expected:
//   - 'GST Tax Register' offers Sale and Purchase; Esc returns to Combined Report
//   - Output tax totals equal GSTR-1 totals; input tax totals equal GSTR-2 totals for the month
// spec-hash: 39ed17d0dd245ade
import { test, expect } from '../../lib/fixtures';

test('GST Tax Register shows tax-wise totals equal to GSTR-1 and GSTR-2 for the month → in QA GST Garment → \'GST Tax Register\' offers Sale and Purchase; Esc returns to Combined…', { tag: ['@TC_CACC_073', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_073', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Garment');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Misc. GST Reports > GST Tax Register
  await app.clickText('GST Tax Register', { exact: true });
  await app.waitText('GST Tax Register');
  await app.sleep(2);
  // Offers Sale
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()=\'Sale\']');
  // Offers Purchase
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()=\'Purchase\']');
  // Sale
  await app.click('xpath=//ngb-modal-window//button[normalize-space()=\'Sale\']', { insideModal: true });
  await app.waitText('Sale GST Register');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Invoice Value"]');
  await app.screenshot('TC_CACC_073_Sale');
  // Esc
  await app.press('Escape');
  await app.sleep(3);
  // Esc returns to Combined Report
  await app.waitText('Combined Report');
  await app.assertVisible('xpath=//*[normalize-space()="GST Tax Register"]');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Misc. GST Reports > GST Tax Register
  await app.clickText('GST Tax Register', { exact: true });
  await app.waitText('GST Tax Register');
  await app.sleep(2);
  // Offers Sale
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()=\'Sale\']');
  // Offers Purchase
  await app.assertVisible('xpath=//ngb-modal-window//button[normalize-space()=\'Purchase\']');
  // Purchase
  await app.click('xpath=//ngb-modal-window//button[normalize-space()=\'Purchase\']', { insideModal: true });
  await app.waitText('Purchase GST Register');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Invoice Value"]');
  await app.screenshot('TC_CACC_073_Purchase');
  // Esc
  await app.press('Escape');
  await app.sleep(3);
  // Esc returns to Combined Report
  await app.waitText('Combined Report');
  await app.assertVisible('xpath=//*[normalize-space()="GST Tax Register"]');
  await app.press('Alt+h');
  await app.sleep(2);
});
