// TC_CACC_077: GSTR-3B section 3.1 outward supplies equals GSTR-1 taxable and tax of the month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, reconcile, passed
// Preconditions:
//   - Data: sales and a credit note in the month
//   - KB: careportal:304846 (3.1 details of outward supplies including invoices, debit notes, credit notes)
// Expected:
//   - 3.1 (a) taxable value and IGST / CGST / SGST equal GSTR-1 net of credit / debit notes for the same month
// spec-hash: 75d68280da90a304
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B section 3.1 outward supplies equals GSTR-1 taxable and tax of the month → in QA GST Chemist → open Report → 1 (a) taxable value and IGST / CGST / SGST equal GSTR-1 net of credit…', { tag: ['@TC_CACC_077', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_077', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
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
  // GSTR-1 (current month) total taxable value (HSN/SAC Summary line = B2B + B2C Large + B2C Small)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"]', 'tx');
  // GSTR-1 total IGST
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="IntegratedTax"]', 'igst');
  // GSTR-1 total CGST (= SGST)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="CentralTax"]', 'cgst');
  await app.screenshot('TC_CACC_077_gstr1');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Open GSTR-3B
  await app.clickText('GSTR-3B', { exact: true });
  // 'GST Return 3B' window
  await app.waitText('GST RETURN 3B');
  // Month Nov (the month of the GSTR-1 above)
  await app.select('#filterType', 'Nov', { insideModal: true });
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Outward taxable supplies');
  await app.sleep(2);
  // 3.1(a) taxable value = GSTR-1 total taxable
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.tx}"]');
  // 3.1(a) IGST = GSTR-1 IGST
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="IntegratedTaxAmt"][normalize-space()="{ctx.igst}"]');
  // 3.1(a) CGST = GSTR-1 CGST
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="CentralTaxAmt"][normalize-space()="{ctx.cgst}"]');
  // 3.1(a) SGST = GSTR-1 CGST (intra-state split)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="NameofSupplies"][contains(normalize-space(.),"(a) Outward taxable supplies")]]//div[@col-id="StateUTTaxAmt"][normalize-space()="{ctx.cgst}"]');
  await app.screenshot('TC_CACC_077');
});
