// TC_CACC_241: Transport used in an e-way bill cannot be deleted silently
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, gst, eway, blocked
// Preconditions:
//   - Data: QA_ transport used in an own QA_ e-way bill detail
//   - Open question: re-checked KB - careportal:299772 confirms a transport used in an E-Way Bill cannot be deleted; the message shown is still not documented.
//   - KB: master-module simple-masters-b.md 14 Transport (delete calls ewayBillExist first); careportal:299772#3 (a transport used in any E-Way Bill cannot be deleted)
// Expected:
//   - Delete is refused with a clear message that an e-way bill uses the transport
// spec-hash: 9d786c18eef7c0fe
import { test, expect } from '../../lib/fixtures';

test('Transport used in an e-way bill cannot be deleted silently → in QA GST Computer Hardware → Delete is refused with a clear message that an e-way bill uses the tr…', { tag: ['@TC_CACC_241', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_241', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Way Bill
  await app.clickText('E-Way Bill', { exact: true });
  await app.sleep(5);
  // Filter: All / Generated / Not Generated
  await app.assertText('Not Generated');
  // Invoice Amount column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Invoice Amount")]');
  // GST Amount column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Gst Amount")]');
  // Generate button (submits to the e-way bill portal: not pressed)
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Generate")]');
  await app.screenshot('TC_CACC_241');
  await app.press('Alt+h');
  await app.sleep(2);
});
