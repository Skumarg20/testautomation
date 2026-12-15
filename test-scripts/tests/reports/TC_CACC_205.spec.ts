// TC_CACC_205: Output CGST / SGST / IGST ledger balances for a month equal GSTR-1 tax totals
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: reports   Priority: p1
// Tags: trade:all, reports, gst, reconcile, passed
// Preconditions:
//   - Manual steps: Ledger report of Output CGST, SGST, IGST for the month; GSTR-1 for the month
//   - KB: careportal:298302
// Expected:
//   - Credit totals of the output tax ledgers equal GSTR-1 CGST / SGST / IGST net of credit notes
// spec-hash: d2e9c03eb6a19813
import { test, expect } from '../../lib/fixtures';

test('Output CGST / SGST / IGST ledger balances for a month equal GSTR-1 tax totals → in QA GST Chemist → Credit totals of the output tax ledgers equal GSTR-1 CGST / SGST / IG…', { tag: ['@TC_CACC_205', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_205', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Chemist');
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
  // GSTR-1 (current month) total taxable value (HSN/SAC Summary line = B2B + B2C Large + B2C Small)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"]', 'tx');
  // GSTR-1 total IGST
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="IntegratedTax"]', 'igst');
  // GSTR-1 total CGST (= SGST)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="CentralTax"]', 'cgst');
  await app.screenshot('TC_CACC_077_gstr1');
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  // Search 'Output'
  await app.fill('input[placeholder="Search here.."]', 'Output');
  await app.sleep(3);
  // CGST Output balance (Cr) = GSTR-1 CGST
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Output"]]//div[@col-id="0"][contains(translate(normalize-space(.),",",""),"{ctx.cgst}")][contains(.,"Cr")]', { note: 'CGST Output balance (Cr) = GSTR-1 CGST' });
  // SGST Output balance (Cr) = GSTR-1 CGST/SGST
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Output"]]//div[@col-id="0"][contains(translate(normalize-space(.),",",""),"{ctx.cgst}")][contains(.,"Cr")]', { note: 'SGST Output balance (Cr) = GSTR-1 CGST/SGST' });
  // IGST Output balance (Cr) = GSTR-1 IGST
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="IGST Output"]]//div[@col-id="0"][contains(translate(normalize-space(.),",",""),"{ctx.igst}")][contains(.,"Cr")]', { note: 'IGST Output balance (Cr) = GSTR-1 IGST' });
  await app.screenshot('TC_CACC_205');
  await app.press('Alt+h');
  await app.sleep(2);
});
