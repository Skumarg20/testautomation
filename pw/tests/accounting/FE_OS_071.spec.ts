// FE_OS_071: Ageing by Due Date for a party with no Credit Days   (P3, Edge)
// Expected: due date = bill date (+0), so the bill is in 31-60 and Overdue = 40. A due date of 1900-01-01 would push it into the last
//           bucket - that is a defect. 'Show Overdue Bill' = No hides the Overdue column
// CONFLICT (sheet): api_rules / SaleChallanBill.cs say dueDate defaults to 1900-01-01 when null; voucher notes say it falls back to the
// entry date. TODO live: CONFLICT which applies to a 0-credit-day sale; the config row path and the Overdue column header.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Sale BackDate Billing = Yes and Outstanding Report Configuration 'Show Overdue Bill' (263) set by
// the test (put back automatically); a NEW Bill-By-Bill debtor per run (QA_Party_OS_N07_<run>, Credit Days 0).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const overdue = (h: string) => /overdue|outstanding\s*days/i.test(h);

test('Due-date ageing with Credit Days 0 → new debtor → bill 1,000 dated today-40 → Outstanding bill-wise → F4 Due Date → OK → bill in 31-60 → Show Overdue Bill = Yes → Overdue 40 → No → Overdue hidden',
  { tag: ['@FE_OS_071', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_071', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_N07');

  // 1. Bill dated today-40
  const bill = await rs.saleBillOn(app, party, 1000, 40, { create: true });

  // 2. Bill-wise view; 3. F4 -> Due Date -> OK
  await rs.billWise(app, party);
  let g = await rs.readGrid(app);
  let row = rs.billRows(g).find((r) => r.BillNo === bill);
  await app.note(`RECORD: Due Date shown ${row?.['col:DueDate']}`);
  expect(row?.['col:DueDate'], 'due date = bill date (+0), not 01-01-1900').toBe(rs.daysAgo(40));
  await rs.openAgeing(app);
  await rs.ageingBasis(app, 'Due Date');
  await rs.ageingOk(app);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_071_ageing');
  row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(rs.bucketsWithAmount(row!, g.heads), 'by Due Date: 31-60 (not the last bucket)').toEqual([rs.bucketHead(g.heads, 31, 60)]);

  // 4. Show Overdue Bill = Yes -> reopen -> Overdue 40
  await app.setSetting('Outstanding Report Configuration > Show Overdue Bill = Yes');
  await rs.billWise(app, party);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_071_overdue');
  const head = g.heads.find(overdue);
  expect(head, 'Overdue column shown').toBeTruthy();
  row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(os.num(row![head!]), 'Overdue = 40').toBe(40);

  // ... set No -> the column is hidden
  await app.setSetting('Outstanding Report Configuration > Show Overdue Bill = No');
  await rs.billWise(app, party);
  g = await rs.readGrid(app);
  expect(g.heads.some(overdue), 'Overdue column hidden').toBe(false);
  await rs.home(app);
});
