// TC_CACC_030: Sale Register total equals the sum of sale bills in the Sale bill list for the period
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile
// Preconditions:
//   - Manual steps: Inventory Report > Sale Register for a month; Sale > Bill list for the same month
//   - KB: onedrive Custome_Sales_Report_v1.0, jira:MBC-18068 (check sale register report)
// Expected:
//   - Number of bills and total invoice value are the same in both
// Sources:
//   - test-scripts/tests/reports/TC_CACC_031.spec.ts (menu search -> Sales - Register(All), Month / Debit / Credit / Monthly col-ids, passed)
//   - test-scripts/tests/sales/TC_COTH_183.spec.ts (GST Invoice List col-id totaliteminvoice)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Sale Register total equals the sum of the sale bills of the month → in QA GST Computer Hardware → open Sales - Register(All), read this month → open the GST Invoice List for this month → number of bills and total invoice value are the same', { tag: ['@TC_CACC_030', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Sale Register (Sales - Register(All)) shows month rows with taxable Debit / Credit / Monthly only (TC_CACC_031); its bill-count / invoice-value view and the GST Invoice List total are not known from recordings or the code KB, so the two totals cannot be read yet.');
  app.meta({ id: 'TC_CACC_030', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Register', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Inventory Report / Sales Reports / Sales - Register(All)"]', { insideModal: true });
  await app.waitText('Monthly Balance');
  await app.sleep(3);
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="December"]]//div[@col-id="Credit"]', 'reg_dec');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  await app.click('#txtthisMonth');
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
