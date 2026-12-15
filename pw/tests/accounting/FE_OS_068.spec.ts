// FE_OS_068: Date range From/To includes a bill dated exactly on the To date and excludes the next day   (P3, Edge)
// Expected: the bill dated D is listed; the bill dated D+1 is not
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Sale BackDate Billing = Yes (put back after); a NEW Bill-By-Bill debtor per run (QA_Party_OS_N03_<run>);
// D = today-3, D+1 = today-2 (inclusive bound not confirmed in code - sheet note). TODO live: Alt+D popup selectors.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Date range To is inclusive → new debtor → bills dated D (today-3) and D+1 (today-2) → Outstanding bill-wise → Alt+D From FY start To D → bill D listed, bill D+1 not',
  { tag: ['@FE_OS_068', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_068', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_N03');

  // 1. Two bills dated D and D+1
  const bD = await rs.saleBillOn(app, party, 1000, 3, { create: true });
  const bD1 = await rs.saleBillOn(app, party, 500, 2);

  // 2. Bill-wise view, Alt+D From FY start To D
  await rs.billWise(app, party);
  await rs.reportDates(app, rs.fyStart(), rs.daysAgo(3));
  const rows = rs.billRows(await rs.readGrid(app));
  await app.screenshot('FE_OS_068');
  expect(rows.some((r) => r.BillNo === bD), 'bill dated D listed').toBe(true);
  expect(rows.some((r) => r.BillNo === bD1), 'bill dated D+1 not listed').toBe(false);
  await rs.home(app);
});
