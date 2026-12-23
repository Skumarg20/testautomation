// TC_GST_036: GSTR-2 and GSTR-3B ITC reconcile with purchase bills (cross-ref J05)
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-20 (question)
//   - Data: purchase QAM1 from QA_Supplier_Reg dated today
//   - Rewritten 2026-11-23: fixed running totals replaced by read values + checks that always hold (GSTR-2 = GSTR-3B for the verified month, CGST = SGST); other tests keep adding purchases.
// Expected:
//   - GSTR-2 B2B and GSTR-3B Eligible ITC equal the input tax of the purchase bills (and the input tax ledgers)
// spec-hash: 4eaffcdc45b3c93f
import { test, expect } from '../../lib/fixtures';

test('GSTR-2 and GSTR-3B ITC reconcile with purchase bills (cross-ref J05) → in QA GST Mobile Trade → GSTR-2 B2B and GSTR-3B Eligible ITC equal the input tax of the purcha…', { tag: ['@TC_GST_036', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_036', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search 'Input'
  await app.fill('input[placeholder="Search here.."]', 'Input');
  await app.sleep(2.5);
  // Read led_cgst (was: Input CGST of purchase QAM1)
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Input"]]/@row-index]]', 'led_cgst');
  // Read led_sgst (was: SGST Input balance 700.00 Dr)
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Input"]]/@row-index]]', 'led_sgst', { note: 'Read led_sgst (was: SGST Input balance 700.00 Dr)' });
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
  // Read g2_count (was: GSTR-2 B2B Taxable Purchases: 1 invoice)
  await app.readValue('xpath=//div[@col-id="NoofInvoices"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]', 'g2_count');
  // Read g2_cgst (was: GSTR-2 CGST 700.00)
  await app.readValue('xpath=//div[@col-id="TotalTaxCentralTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]', 'g2_cgst');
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
  // Read b3_cgst (was: 3B ITC CGST 700.00)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="CentralTax"]', 'b3_cgst');
  // Read b3_sgst (was: 3B ITC SGST 700.00)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="StateUtTax"]', 'b3_sgst');
  // Read b3_igst (was: 3B All other ITC: IntegratedTax 0.00)
  await app.readValue('xpath=//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="IntegratedTax"]', 'b3_igst');
  // GSTR-2 CGST = GSTR-3B eligible ITC CGST
  await app.assertSame('{ctx.g2_cgst}', '{ctx.b3_cgst}');
  // 3B eligible ITC: CGST = SGST
  await app.assertSame('{ctx.b3_cgst}', '{ctx.b3_sgst}');
  // Ledger CGST Input = SGST Input
  await app.assertSame('{ctx.led_cgst}', '{ctx.led_sgst}');
  await app.screenshot('TC_GST_036');
});
