// FE_OS_070: A bill older than 365 days lands in the open-ended last bucket   (P3, Edge)
// Expected: after F4 Ageing > OK (default slabs 1-30 ... 121-365), the 500 opening bill dated 400 days ago is only in the
//           last, open bucket '366 and above' (shown by the app as '>= 366')
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark", Remark "not understand the case").
// Applied: the sheet steps are rewritten as plain numbered steps (how the old bill is made - an opening bill-wise row of a
// new customer - which report, which key, what to read) in case_details.json FE_OS_070; each is a test.step below with
// the same number and words. Checks are unchanged.
// Company QA GST Billing General; a NEW Bill-By-Bill party per run with opening 500 Dr and one bill-wise opening row dated today-400.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Old opening bill in the open last bucket → new Bill-By-Bill party, opening 500 Dr, bill-wise row dated today-400 → Outstanding Receivable (Alt+O) → party → Enter → F4 → OK → the 500 is in 366 and above',
  { tag: ['@FE_OS_070', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_070', createsData: true });
  const party = os.freshName('QA_Party_OS_070');
  const ob = 'OB-400';

  await test.step('1. Open company QA GST Billing General', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2. Create the customer QA_Party_OS_070_<run> (Sundry Debtors, Bill By Bill): Opening Balance 500 Dr > Enter to Dr/Cr > Enter > Opening Balance window: one row Date = today - 400 days, Bill No OB-400, Amount 500 > F10; save the ledger', async () => {
    // live 17-Dec-2026: the bill-wise window opens from the Dr/Cr box, not from Enter on the amount (rs.openingBalanceBillWise)
    await rs.newLedgerWithOpening(app, party, { amount: 500, bills: [{ no: ob, amount: 500, daysAgo: 400 }] });
  });

  await test.step('3. Open Outstanding Receivable Ledger Wise (Alt+O), search the customer, press Enter for the bill-wise view', async () => {
    await rs.billWise(app, party);
  });

  await test.step('4. Press F4 (Ageing Analysis), keep the default slabs and Bill Date, press OK', async () => {
    await rs.openAgeing(app);
    await rs.ageingOk(app);
  });

  await test.step("5. Check the OB-400 row: the 500 is only in the last bucket '366 and above'; every other bucket is empty", async () => {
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
});
