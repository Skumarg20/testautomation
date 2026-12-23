// TC_CACC_063: GST Summary button opens HSN Summary and Tax Summary
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, hsn, app_defect
// Preconditions:
//   - Manual steps: GSTR-1 -> GST Summary -> HSN Summary; back -> Tax Summary
//   - KB: careportal:298302, careportal:308608
// Expected:
//   - HSN Summary lists HSN-wise totals; Enter on an HSN lists all bills of that HSN; double click opens a bill
//   - Tax Summary lists totals by tax rate
// Known issue: yes
// spec-hash: e7f02981e56e31a1
import { test, expect } from '../../lib/fixtures';

test('GST Summary button opens HSN Summary and Tax Summary → in QA GST Pharma Distribution → go to /report/gst/gstr1 → HSN Summary lists HSN-wise totals; Enter on an HSN lists all bills of…', { tag: ['@TC_CACC_063', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_063', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Report > Statutory Report > GSTR-1
  await app.goto('/report/gst/gstr1');
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // GST Summary button
  await app.click('xpath=//button[normalize-space()="GST Summary"]');
  await app.waitText('HSN Summary');
  await app.clickText('HSN Summary', { insideModal: true });
  // HSN/SAC Summary for the period
  await app.waitText('HSN/SAC Summary');
  // HSN 12345678 at 12% (QA_Item_GST12 bills)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="HSN"][normalize-space()="12345678"]][.//div[@col-id="Rate"][normalize-space()="12.00"]]');
  // HSN 12345678 at 5% (QA_Item_GST5 bill)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="HSN"][normalize-space()="12345678"]][.//div[@col-id="Rate"][normalize-space()="5.00"]]');
  // Select the 12% HSN line
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Rate"][normalize-space()="12.00"]', { note: 'Select the 12% HSN line' });
  // Enter: bills of that HSN
  await app.press('Enter');
  await app.waitText('Receiver Name');
  // Bills of the HSN are listed (B2B bill of QA_Party_Registered)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Registered"]]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]]');
  await app.screenshot('TC_CACC_063');
  await app.press('Escape');
  await app.sleep(2);
  // Back to GSTR-1
  await app.press('Escape');
  await app.waitText('B2B Invoices');
  // GST Summary again
  await app.click('xpath=//button[normalize-space()="GST Summary"]');
  await app.waitText('Tax Summary');
  await app.clickText('Tax Summary', { insideModal: true });
  // Tax Wise Summary
  await app.waitText('Tax Wise Summary');
  // Totals for the 12% rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Rate"][normalize-space()="12.00"]');
  // Totals for the 5% rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Rate"][normalize-space()="5.00"]');
  await app.screenshot('TC_CACC_063b');
});
