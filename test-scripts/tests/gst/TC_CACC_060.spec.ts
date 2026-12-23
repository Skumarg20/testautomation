// TC_CACC_060: GSTR-1 lists B2B, B2C Large, B2C Small, CDN, Exports, Advances, Nil, HSN rows
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, positive, passed
// Preconditions:
//   - Manual steps: Report > Statutory Report > GSTR-1 -> Date (Alt+D) a month
//   - KB: careportal:298302 (B2B Taxable Sales / Reverse Charge Supplies, B2C Large / Small, Non-GST, HSN/SAC Summary), e2e_scripts gst-report.md Live facts
// Expected:
//   - Rows B2B Invoices (Taxable Sales, Reverse charge supplies), B2C(Large), B2C(Small), Credit/Debit Notes (Registered / Unregistered), Exports, Tax Liability (Advances), Nil / Exempt / Non-GST, HSN/SAC Summary with Vouchers, Taxable, IGST, CGST, SGST, Cess, Tax, Invoice amount
// spec-hash: b56925cc8bce8a34
import { test, expect } from '../../lib/fixtures';

test('GSTR-1 lists B2B, B2C Large, B2C Small, CDN, Exports, Advances, Nil, HSN rows → in QA GST Computer Hardware → open Report → Rows B2B Invoices (Taxable Sales, Reverse charge supplies), B2C(Large…', { tag: ['@TC_CACC_060', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_060', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Row B2B
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"B2B")]');
  // Row Taxable
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Taxable")]');
  // Row Reverse
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Reverse")]');
  // Row B2C(Large)
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Large)")]');
  // Row B2C(Small)
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Small)")]');
  // Row Credit/Debit
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Credit/Debit")]');
  // Row Exports
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Exports")]');
  // Row Tax
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Tax")]');
  // Row Adjustment
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Adjustment")]');
  // Row Nil
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Nil")]');
  // Row Exempted
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Exempted")]');
  // Row Non-GST
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Non-GST")]');
  // Row HSN/SAC
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"HSN/SAC")]');
  // Row Document
  await app.assertVisible('xpath=//div[@col-id="Particulars"][contains(normalize-space(.),"Document")]');
  // Column No. of vouchers
  await app.assertText('No. of vouchers');
  // Column Taxable Value
  await app.assertText('Taxable Value');
  // Column Integrated Tax
  await app.assertText('Integrated Tax');
  // Column Central Tax
  await app.assertText('Central Tax');
  await app.screenshot('TC_CACC_060');
});
