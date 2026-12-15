// FE_OS_070: A bill older than 365 days lands in the open-ended last bucket   (P3, Edge)
// Expected: the 500 is in the last bucket '366 and above' (From = last To + 1, To open)
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill party per run with opening 500 Dr and one bill-wise opening row dated today-400.
// TODO live: the bill-wise Opening Balance window of Create Ledger (how it opens from #txtOpeningBalance, its column headers Date /
// Bill No / Amount) - lib/outstandingReportSteps.ts openingBalance.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Old opening bill in the open last bucket → new Bill-By-Bill party, opening 500 Dr, bill-wise row dated today-400 → Outstanding Receivable (Alt+O) → party → Enter → F4 → OK → the 500 is in 366 and above',
  { tag: ['@FE_OS_070', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_070', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_070');
  const ob = 'OB-400';

  // 1. Ledger with opening 500 Dr, one opening row dated today-400
  await rs.newLedger(app, party, { opening: { amount: 500, bills: [{ no: ob, amount: 500, daysAgo: 400 }] } });

  // 2. Bill-wise view; 3. F4 -> OK
  await rs.billWise(app, party);
  await rs.openAgeing(app);
  await rs.ageingOk(app);
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_070');
  const row = rs.billRows(g).find((r) => r.BillNo === ob);
  expect(row, 'the opening row is listed').toBeTruthy();
  const last = rs.bucketHead(g.heads, 366, null);
  expect(last, "bucket '366 and above' shown").toBeTruthy();
  expect(rs.bucketsWithAmount(row!, g.heads), 'the 500 is only in the last bucket').toEqual([last]);
  expect(os.num(row![last!]), 'amount 500').toBe(500);
  await rs.home(app);
});
