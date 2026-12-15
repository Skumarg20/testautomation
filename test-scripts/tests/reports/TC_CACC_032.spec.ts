// TC_CACC_032: Purchase Register total equals the sum of purchase bills and GSTR-2 for the month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, gst, reconcile, unverified
// Preconditions:
//   - Manual steps: Purchase Register for a month; Purchase bill list; GSTR-2 for the month
//   - Open question: re-checked KB - nothing states whether GSTR-2 includes unregistered-supplier purchases in the total.
//   - KB: onedrive Custome_Sales_Report_v1.0; careportal:308369#0, jira:MBC-15927 (re-checked)
// Expected:
//   - Purchase Register total = purchase bill list total; taxable value matches GSTR-2
// Sources:
//   - test-scripts/tests/reports/TC_CACC_206.spec.ts (GSTR-2 Alt+D period, Taxable row, col-ids NoofInvoices / TotalTax*, QA GST Pharma Distribution Nov 2026 purchases QAP1-QAP4 from registered suppliers, passed)
//   - test-scripts/tests/reports/TC_CACC_031.spec.ts (register: menu search, Month / Debit / Credit col-ids, whole rupees, passed)
// Notes:
//   - November 2026 is a closed month in QA GST Pharma Distribution (only registered suppliers), so the open question about unregistered purchases does not arise.
//   - GSTR-2 taxable col-id is taken from GSTR-1 (TaxableValue) with TotalTaxableValue as the GSTR-2 style alternative: not seen live.
//   - The register shows whole rupees (TC_CACC_031), so the GSTR-2 taxable is compared without its paise, as TC_CACC_031 does.
//   - The purchase bill list total is not compared: its footer total is not known from recordings.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Purchase Register total equals GSTR-2 taxable value for the month → in QA GST Pharma Distribution → GSTR-2 for 01-11-2026..30-11-2026, read B2B taxable value → open Purchase - Register(All) → November purchases (Debit) = GSTR-2 taxable value', { tag: ['@TC_CACC_032', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_032', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '01-11-2026', { insideModal: true, fixedDate: true });
  await app.fill('input#toDateFilter', '30-11-2026', { insideModal: true, fixedDate: true });
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // GSTR-2 B2B taxable value (row "Taxable")
  const g2 = await app.readValue('xpath=(//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]//div[@col-id="TaxableValue" or @col-id="TotalTaxableValue"])[1]', 'g2_taxable');
  await app.screenshot('TC_CACC_032_gstr2');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Menu search: Purchase - Register(All)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Register', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[contains(normalize-space(),"Purchase - Register(All)")]', { insideModal: true });
  await app.waitText('Monthly Balance');
  await app.sleep(3);
  const reg = await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="November"]]//div[@col-id="Debit"]', 'reg_nov');
  // Register November purchases = GSTR-2 taxable value (register in whole rupees)
  await app.assertSame(String(Math.trunc(num(g2))), String(num(reg)), { note: 'Purchase Register November = GSTR-2 taxable' });
  await app.screenshot('TC_CACC_032');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
