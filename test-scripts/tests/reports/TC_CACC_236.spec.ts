// TC_CACC_236: Ageing by Due Date buckets bills by days past due instead of bill date   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_236_<time> with Credit Days 30 and ONE
// credit bill of 1,000 dated today - 50 (due today - 20), so it has no other open bills (the sheet's QA_Party_Debtor).
// Data notes: company QA GST Billing General (os.COMPANY). 'Sale BackDate Billing' = Yes via ensureSetting (put back by
// the fixture). Steps of the same check in accounting/FE_OS_046 (lib/outstandingReportSteps.ts: saleBillOn, billWise,
// the Ageing popup F4 'Ageing Analysis', readGrid; slab group headers seen live 14-Dec-2026, FE_OS_044).
// Destructive: creates a party and a back-dated sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing by Due Date buckets bills by days past due instead of bill date',
  { tag: ['@TC_CACC_236', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_236', createsData: true });
  const party = os.freshName('QA_Party_CACC_236');
  let bill = '';

  await test.step('Precondition: QA_Party_Debtor has a credit bill dated 50 days ago with 30 credit days (due 20 days ago); no other open bills', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Sale BackDate Billing = Yes');
    bill = await rs.saleBillOn(app, party, 1000, 50, { create: { creditDays: 30 } });
  });

  await test.step('1. Open Report > Combined Report > Accounts tab > Outstanding Report > Receivable > Ledger Wise, tick QA_Party_Debtor, Enter.', async () => {
    await rs.billWise(app, party);
    const rows = rs.billRows(await rs.readGrid(app));
    expect(rows.map((r) => r.BillNo), 'the party has only the test bill open').toEqual([bill]);
    expect(rows[0]['col:DueDate'], 'Due Date = bill date + 30 = today - 20').toBe(rs.daysAgo(20));
  });

  await test.step("2. Click 'Ageing Analysis'; keep the default slabs (1-30, 31-60, 61-90, 91-120, 121-365).", async () => {
    const slabs = await rs.openAgeing(app);
    expect(slabs.map((s) => `${s.from}-${s.to}`), 'default slabs').toEqual(['1-30', '31-60', '61-90', '91-120', '121-365']);
  });

  await test.step("3. Select the radio 'Due Date' and click Ok.", async () => {
    await rs.ageingBasis(app, 'Due Date');
    const ok = await rs.ageingOk(app);
    expect(ok.alerts, 'no validation alert').toEqual([]);
  });

  await test.step('4. Note which column shows the bill amount.', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_236_due');
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(row, 'the bill is listed').toBeTruthy();
    expect(rs.bucketsWithAmount(row!, g.heads), 'Due Date: the bill is in the 1-30 column (20 days past due)').toEqual([rs.bucketHead(g.heads, 1, 30)]);
    expect(os.num(row![rs.bucketHead(g.heads, 1, 30)!]), 'the 1-30 column shows the bill amount 1,000').toBe(1000);
  });

  await test.step("5. Go back, open Ageing Analysis, select 'Bill Date' (default), Ok.", async () => {
    await rs.billWise(app, party);
    await rs.openAgeing(app);
    await rs.ageingBasis(app, 'Bill Date');
    await rs.ageingOk(app);
  });

  await test.step('6. Note the column again.', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_236_bill');
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(row, 'the bill is listed').toBeTruthy();
    expect(rs.bucketsWithAmount(row!, g.heads), 'Bill Date: the bill is in the 31-60 column (50 days old)').toEqual([rs.bucketHead(g.heads, 31, 60)]);
    expect(os.num(row![rs.bucketHead(g.heads, 31, 60)!]), 'the 31-60 column shows the bill amount 1,000').toBe(1000);
  });

  await rs.home(app);
});
