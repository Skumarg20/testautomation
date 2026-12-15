// FE_OS_044: Ageing Analysis (F4): default slabs and bucket placement by bill date   (P2, Functional; was TC_CACC_046, absorbs TC_CACC_047/048)
// Expected: popup defaults 1-30, 31-60, 61-90, 91-120, 121-365 with Bill Date selected; OK adds an open bucket 366+;
//           the 45-day bill is in 31-60, the 100-day bill in 91-120
// CONFLICT (sheet): careportal names a 'current' column; code defaults start at 1 day, so the bill dated today (0 days) is outside
//           every slab - recorded only (see FE_OS_069).
// Reviewer remark: "Incomplete" - written as far as the steps go. TODO live: reviewer remark "Incomplete"; complete the steps with the lead.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Credit Days 0); Sale BackDate Billing = Yes (put back after).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing by bill date puts each bill in its slab → new Bill-By-Bill debtor → bills dated today-45 (1,000), today-100 (500) and today (300) → Outstanding Receivable (Alt+O) → party → Enter → F4: slabs 1-30, 31-60, 61-90, 91-120, 121-365, Bill Date → OK → open bucket 366+, 45-day bill in 31-60, 100-day bill in 91-120',
  { tag: ['@FE_OS_044', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_044', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_044');

  // 1. Three bills: today-45, today-100, today
  const b45 = await rs.saleBillOn(app, party, 1000, 45, { create: true });
  const b100 = await rs.saleBillOn(app, party, 500, 100);
  const b0 = await rs.saleBillOn(app, party, 300, 0);

  // 2. Bill-wise view; 3. F4 -> popup
  await rs.billWise(app, party);
  const slabs = await rs.openAgeing(app);
  await app.screenshot('FE_OS_044_popup');
  expect(slabs.map((s) => `${s.from}-${s.to}`), 'default slabs').toEqual(['1-30', '31-60', '61-90', '91-120', '121-365']);
  expect(await rs.ageingBasisShown(app), 'Bill Date is selected').toMatch(/Bill Date/i);
  const ok = await rs.ageingOk(app);
  expect(ok.alerts, 'no validation alert').toEqual([]);

  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_044_ageing');
  await app.note(`Ageing columns: ${JSON.stringify(g.heads)}`);
  expect(rs.bucketHead(g.heads, 366, null), 'OK added the open bucket 366 and above').toBeTruthy();
  const rows = rs.billRows(g);
  const r45 = rows.find((r) => r.BillNo === b45);
  const r100 = rows.find((r) => r.BillNo === b100);
  expect(r45, 'the 45-day bill is listed').toBeTruthy();
  expect(r100, 'the 100-day bill is listed').toBeTruthy();
  expect(rs.bucketsWithAmount(r45!, g.heads), '45-day bill').toEqual([rs.bucketHead(g.heads, 31, 60)]);
  expect(rs.bucketsWithAmount(r100!, g.heads), '100-day bill').toEqual([rs.bucketHead(g.heads, 91, 120)]);
  // CONFLICT: the bill dated today (0 days) - which bucket, if any (recorded, not asserted)
  const r0 = rows.find((r) => r.BillNo === b0);
  await app.note(`CONFLICT record: bill dated today (${b0}) is in ${JSON.stringify(r0 ? rs.bucketsWithAmount(r0, g.heads) : 'not listed')}`);
  await rs.home(app);
});
