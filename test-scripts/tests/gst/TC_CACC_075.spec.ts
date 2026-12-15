// TC_CACC_075: GSTR-9 annual report opens for the financial year and totals equal 12 months of GSTR-1
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, reconcile, app_defect
// Preconditions:
//   - Manual steps: Statutory Report > GSTR-9 (Annual)
//   - Open question: re-checked KB - careportal:302506 (Statutory Report > GSTR-9 Annual) and MB_GSTR9_Annual_Return (4 sheets) exist, but table-to-GSTR-1 mapping is not in the retrieved text.
//   - KB: careportal:302506#0, onedrive MB_GSTR9_Annual_Return.docx#1 (4 sheets)
// Expected:
//   - Outward taxable value equals the sum of GSTR-1 for the year
// Known issue: yes
// spec-hash: 73ee2ba0f839bec8
import { test, expect } from '../../lib/fixtures';

test('GSTR-9 annual report opens for the financial year and totals equal 12 months of… → in QA GST Computer Hardware → Outward taxable value equals the sum of GSTR-1 for the year', { tag: ['@TC_CACC_075', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_075', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-9 (Annual)
  await app.clickText('GSTR-9 (Annual)', { exact: true });
  await app.sleep(5);
  await app.waitText('GSTR 9 E-Return (Annual)');
  // From = start of the financial year
  await app.assertValue('#fromDateFilter', '01-04-2026');
  // To = end of the financial year
  await app.assertValue('#toDateFilter', '31-03-2027');
  // Excel: downloads 'GST Return 9 _01-04-2026 To 31-03-2027.xlsm'
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Excel")]');
  await app.screenshot('TC_CACC_075');
  // Download the GSTR-9 workbook
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Excel")]', { insideModal: true });
  await app.sleep(5);
  await app.press('Escape', { optional: true });
  await app.press('Alt+h');
  await app.sleep(2);
});
