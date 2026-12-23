// FE_OS_048: Bills are listed in bill date order   (P3, Functional; was TC_CACC_049)
// Expected: rows in ascending bill date
// Review: TestCases (5).xlsx (18-Dec-2026, Status BY SANYOG "Verified with remark"), Remark "Not Valid". Applied: the case is
// retired - the test is skipped with that reason (as FE_OS_082). The body is kept unchanged for reference; it is not run.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with three bills made OUT of date order
// (today-10, today-30, today-20); Sale BackDate Billing = Yes (put back after).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const day = (s: string) => { const [d, m, y] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };

test('Bills listed by bill date → new debtor → bills dated today-10, today-30, today-20 (made in that order) → Outstanding Receivable (Alt+O) → party → Enter → rows in ascending bill date',
  { tag: ['@FE_OS_048', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  test.skip(true, 'Retired: manual QA review (TestCases (5).xlsx, 18-Dec-2026) marked FE_OS_048 "Not Valid"');
  app.meta({ id: 'FE_OS_048', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_048');
  await rs.saleBillOn(app, party, 500, 10, { create: true });
  await rs.saleBillOn(app, party, 600, 30);
  await rs.saleBillOn(app, party, 700, 20);

  await rs.billWise(app, party);
  const rows = rs.billRows(await rs.readGrid(app));
  await app.screenshot('FE_OS_048');
  const dates = rows.map((r) => r['col:BillDate']);
  await app.note(`Bill dates in screen order: ${dates.join(', ')}`);
  expect(rows.length, 'three bills').toBe(3);
  expect(dates, 'ascending bill date').toEqual([rs.daysAgo(30), rs.daysAgo(20), rs.daysAgo(10)]);
  expect([...dates].sort((a, b) => day(a) - day(b))).toEqual(dates);
  await rs.home(app);
});
