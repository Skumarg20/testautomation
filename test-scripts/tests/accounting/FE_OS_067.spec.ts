// FE_OS_067: Outstanding as on a past date still subtracts receipts made after that date   (P1, Edge)
// Expected: as on today-5 the bill should show 1,000 (the receipt did not exist yet). Code subtracts the bill's current
//           receiveAmount, so it may show 600 - the value is recorded; asserted: 1,000 (the accounting rule)
// CONFLICT (sheet): static reading only - the date filter applies to the bill date; no receipt-date filter seen; 1,000 is the
// accounting rule, not a source statement. TODO live: CONFLICT 1,000 vs 600 - lead decides; Alt+D popup selectors.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Sale BackDate Billing = Yes (put back after); a NEW Bill-By-Bill debtor per run (QA_Party_OS_N02_<run>).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('As-on date ignores later receipts → new debtor → bill 1,000 dated today-10 → receipt 400 today Agst it → Outstanding bill-wise → Alt+D To today-5 → OK → bill shows 1,000 (value recorded)',
  { tag: ['@FE_OS_067', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_067', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_N02');

  // 1. Bill dated today-10; 2. receipt today 400 Agst it
  const bill = await rs.saleBillOn(app, party, 1000, 10, { create: true });
  await os.receipt(app, party, 400, [bill]);

  // 3. The report as on today-5
  await rs.billWise(app, party);
  await rs.reportDates(app, null, rs.daysAgo(5));
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_067');
  const row = rs.billRows(g).find((r) => r.BillNo === bill);
  await app.note(`RECORD: as on ${rs.daysAgo(5)} the bill shows ${row?.['col:Outstanding'] ?? 'not listed'}`);
  expect(row, 'the bill is listed as on today-5').toBeTruthy();
  expect(os.num(row!['col:Outstanding']), 'as on today-5 the receipt did not exist yet').toBe(1000);
  await rs.home(app);
});
