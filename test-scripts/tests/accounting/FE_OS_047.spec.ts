// FE_OS_047: Custom ageing slabs regroup the report; boundaries inclusive   (P3, Edge; was TC_CACC_237)
// Expected: the 15-day bill is in 1-15, the 16-day bill in 16-45 (BETWEEN is inclusive); the last open bucket is 1000+
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run; bills of 1,000 (15 days old) and 500 (16 days old);
// Sale BackDate Billing = Yes (put back after).
// The popup has a fixed 5 rows (code: defaults 1-30 ... 121-365); none can be removed (see the step below).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Custom ageing slabs are inclusive → new debtor → bills 15 and 16 days old → Outstanding Receivable (Alt+O) → party → Enter → F4 → slabs 1-15, 16-45, 46-999 → OK → 15-day bill in 1-15, 16-day bill in 16-45, open bucket 1000+',
  { tag: ['@FE_OS_047', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_047', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_047');
  const b15 = await rs.saleBillOn(app, party, 1000, 15, { create: true });
  const b16 = await rs.saleBillOn(app, party, 500, 16);

  await rs.billWise(app, party);
  await rs.openAgeing(app);
  // Live 21-Dec-2026 (login 2, run 1): the popup has a fixed 5 rows and no way to remove one (Delete did nothing), and
  // code (ageing.modal.ts validateBeforeNavigation :143-172) refuses an empty row (To must be > From) and a From not above
  // the previous To. So the sheet's 1-15 / 16-45 / 46-999 is typed with 46-999 split over rows 3-5 (46-995, 996-997,
  // 998-999): the boundary 15/16 and the open last bucket 1000+ (what the case checks) are the same.
  await rs.ageingSet(app, [[1, 15], [16, 45], [46, 995], [996, 997], [998, 999]]);
  const slabs = await rs.ageingSlabs(app);
  expect(slabs.map((s) => `${s.from}-${s.to}`), 'slabs typed').toEqual(['1-15', '16-45', '46-995', '996-997', '998-999']);
  const ok = await rs.ageingOk(app);
  expect(ok.alerts, 'no validation alert').toEqual([]);

  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_047');
  const rows = rs.billRows(g);
  expect(rs.bucketsWithAmount(rows.find((r) => r.BillNo === b15)!, g.heads), '15-day bill').toEqual([rs.bucketHead(g.heads, 1, 15)]);
  expect(rs.bucketsWithAmount(rows.find((r) => r.BillNo === b16)!, g.heads), '16-day bill').toEqual([rs.bucketHead(g.heads, 16, 45)]);
  expect(rs.bucketHead(g.heads, 1000, null), 'open last bucket 1000+').toBeTruthy();
  await rs.home(app);
});
