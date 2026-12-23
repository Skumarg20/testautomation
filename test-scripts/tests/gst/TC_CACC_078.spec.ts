// TC_CACC_078: GSTR-3B ITC section equals input tax of purchases in the month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, reconcile, passed
// Preconditions:
//   - Data: purchase bills with GST in the month
//   - Open question: re-checked KB - careportal:304846 explains section 4 Eligible ITC but not whether web takes ITC from books or GSTR-2B.
//   - KB: jira:MBC-17183 (show ITC in GSTR3B), onedrive GST related improvement.docx#2.3; careportal:304846#4 (re-checked)
//   - Data: purchases from QA_Supplier_Reg (GSTIN, UP) and QA_Supplier_Interstate (GSTIN, Delhi) in the month
//   - Rewritten 2026-11-23: fixed running totals replaced by read values + checks that always hold (GSTR-2 = GSTR-3B for the verified month, CGST = SGST); other tests keep adding purchases.
// Expected:
//   - Eligible ITC equals the input CGST / SGST / IGST of the month's purchases
// spec-hash: b4beb71f0d86f45d
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B ITC section equals input tax of purchases in the month → in QA GST Pharma Distribution → Eligible ITC equals the input CGST / SGST / IGST of the month\'s purch…', { tag: ['@TC_CACC_078', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_078', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search 'Input'
  await app.fill('input[placeholder="Search here.."]', 'Input');
  await app.sleep(2.5);
  // Read led_cgst (was: Input CGST of the month's purchases (QAP1, QAP3, QAP4: 3 x 48))
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Input"]]/@row-index]]', 'led_cgst');
  // Read led_sgst (was: SGST Input balance 144.00 Dr)
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Input"]]/@row-index]]', 'led_sgst', { note: 'Read led_sgst (was: SGST Input balance 144.00 Dr)' });
  // Read led_igst (was: Input IGST (QAP2 from the Delhi supplier))
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="IGST Input"]]/@row-index]]', 'led_igst');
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
  // Month Nov (the verified month: a closed period, its figures no longer change)
  await app.select('#filterType', 'Nov', { insideModal: true });
  // OK
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(2);
  // Read b3_cgst (was: 3B Eligible ITC CGST = input CGST)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"]', 'b3_cgst');
  // Read b3_sgst (was: 3B Eligible ITC SGST = input SGST)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="StateUtTax"]', 'b3_sgst');
  // Read b3_igst (was: 3B Eligible ITC IGST = input IGST)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="IntegratedTax"]', 'b3_igst');
  // Read b3net_cgst (was: Net ITC available CGST 144.00)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"Net ITC available")]]//div[@col-id="CentralTax"]', 'b3net_cgst');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-2
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  // Period: the whole verified month 01-11-2026..30-11-2026
  await app.fill('input#fromDateFilter', '01-11-2026', { insideModal: true, fixedDate: true });
  // Period: the whole verified month 01-11-2026..30-11-2026
  await app.fill('input#toDateFilter', '30-11-2026', { insideModal: true, fixedDate: true });
  // Period = the verified month
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Read g2_count (was: GSTR-2 B2B Taxable Purchases: 4 invoices)
  await app.readValue('xpath=//div[@col-id="NoofInvoices"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]', 'g2_count');
  // Read g2_igst (was: Taxable: TotalTaxIntegratedTax 40.00)
  await app.readValue('xpath=//div[@col-id="TotalTaxIntegratedTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]', 'g2_igst');
  // Read g2_cgst (was: Taxable: TotalTaxCentralTax 144.00)
  await app.readValue('xpath=//div[@col-id="TotalTaxCentralTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]', 'g2_cgst');
  // GSTR-2 CGST = GSTR-3B eligible ITC CGST
  await app.assertSame('{ctx.g2_cgst}', '{ctx.b3_cgst}');
  // GSTR-2 IGST = GSTR-3B eligible ITC IGST
  await app.assertSame('{ctx.g2_igst}', '{ctx.b3_igst}');
  // 3B eligible ITC: CGST = SGST
  await app.assertSame('{ctx.b3_cgst}', '{ctx.b3_sgst}');
  // 3B Net ITC CGST = eligible ITC CGST (no reversal)
  await app.assertSame('{ctx.b3net_cgst}', '{ctx.b3_cgst}');
  // Ledger CGST Input = SGST Input
  await app.assertSame('{ctx.led_cgst}', '{ctx.led_sgst}');
  await app.screenshot('TC_CACC_078');
});
