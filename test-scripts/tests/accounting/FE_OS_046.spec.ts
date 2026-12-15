// FE_OS_046: Ageing by Due Date buckets by days past due   (P2, Functional; was TC_CACC_236)
// Expected: Due Date: the bill is in 1-30; Bill Date: the bill is in 31-60
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor with Credit Days 30 per run; one bill of 1,000 dated today-50
// (due today-20); Sale BackDate Billing = Yes (put back after).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing by due date vs bill date → new debtor Credit Days 30 → bill 1,000 dated today-50 (due today-20) → Outstanding Receivable (Alt+O) → party → Enter → F4 Due Date → OK: bill in 1-30 → F4 Bill Date → OK: bill in 31-60',
  { tag: ['@FE_OS_046', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_046', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_046');
  const bill = await rs.saleBillOn(app, party, 1000, 50, { create: { creditDays: 30 } });

  await rs.billWise(app, party);
  const due = (await rs.billRows(await rs.readGrid(app))).find((r) => r.BillNo === bill);
  expect(due?.['col:DueDate'], 'Due Date = bill date + 30 = today-20').toBe(rs.daysAgo(20));

  // 2. F4 -> Due Date -> OK
  await rs.openAgeing(app);
  await rs.ageingBasis(app, 'Due Date');
  await rs.ageingOk(app);
  let g = await rs.readGrid(app);
  await app.screenshot('FE_OS_046_due');
  let row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(row, 'bill listed').toBeTruthy();
  expect(rs.bucketsWithAmount(row!, g.heads), 'by Due Date: 1-30').toEqual([rs.bucketHead(g.heads, 1, 30)]);

  // 3. F4 -> Bill Date -> OK
  await rs.openAgeing(app);
  await rs.ageingBasis(app, 'Bill Date');
  await rs.ageingOk(app);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_046_bill');
  row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(rs.bucketsWithAmount(row!, g.heads), 'by Bill Date: 31-60').toEqual([rs.bucketHead(g.heads, 31, 60)]);
  await rs.home(app);
});
