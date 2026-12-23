// TC_CACC_244: GSTR-1 HSN and Tax detail pages open from GST Summary and export to Excel / PDF / print
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, export, app_defect
// Preconditions:
//   - KB: screen GSTRDetailComponent (routes /detail/:type, /hsndetail/:type, /taxdetail/:type; exportpdf, exportexcel, printPdf, search)
// Expected:
//   - Each detail page has search, Excel, PDF and Print; Back returns to GSTR-1
// Known issue: yes
// spec-hash: 7ea66fa0e6f0dc57
import { test, expect } from '../../lib/fixtures';

test('GSTR-1 HSN and Tax detail pages open from GST Summary and export to Excel / PDF… → in QA GST Computer Hardware → Each detail page has search, Excel, PDF and Print; Back returns to GS…', { tag: ['@TC_CACC_244', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_244', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 row HSN/SAC
  await app.click('xpath=//div[@role="row"]//div[@col-id="Particulars"][contains(.,"HSN/SAC")]');
  // Enter opens the detail page
  await app.press('Enter');
  await app.waitText('HSN/SAC Summary');
  await app.sleep(2);
  // Excel
  await app.assertVisible('xpath=//a[@title="Excel"]');
  // PDF
  await app.assertVisible('xpath=//a[@title="PDF"]');
  // Back
  await app.assertVisible('xpath=//a[@title="Back"]');
  await app.screenshot('TC_CACC_244_hsn');
  // Back
  await app.click('xpath=//a[@title="Back"]');
  // Back on GSTR-1
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // GSTR-1 row B2C(Small)
  await app.click('xpath=//div[@role="row"]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]');
  // Enter opens the detail page
  await app.press('Enter');
  await app.waitText('B2C(Small) Invoices');
  await app.sleep(2);
  // Excel
  await app.assertVisible('xpath=//a[@title="Excel"]');
  // PDF
  await app.assertVisible('xpath=//a[@title="PDF"]');
  // Back
  await app.assertVisible('xpath=//a[@title="Back"]');
  await app.screenshot('TC_CACC_244_b2cs');
  // Back
  await app.click('xpath=//a[@title="Back"]');
  // Back on GSTR-1
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"]//div[@col-id="Particulars"][contains(.,"HSN/SAC")]');
  await app.press('Enter');
  await app.waitText('HSN/SAC Summary');
  await app.sleep(2);
  // Print on the detail page (code: printPdf)
  await app.assertVisible('xpath=//*[@title="Print" or normalize-space()="Print"][self::a or self::button]');
  // Search box on the detail page (code: search)
  await app.assertVisible('xpath=//input[@placeholder="Search here.." and not(@id="controlRoomSearchField")]');
});
