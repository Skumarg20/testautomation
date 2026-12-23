// TC_CACC_048: Ageing Analysis is not blank for a party opened from Receivable ledger wise (MB-35129)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: support:MB-35129, careportal:307967, careportal:308592.
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_048_<time>, in place of the shared
// QA_Party_Debtor) with two pending credit sale bills: 1,000 dated today-5 and 500 dated today-40, so with the default
// slabs (1-30, 31-60, ...; bill date basis) the 1,000 is in 1-30 and the 500 in 31-60; the bill-wise Grand Total is 1,500.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Sale BackDate Billing = Yes for the
// back-dated bills (put back after the test, as FE_OS_044). Ageing steps and the slab column names ('1 To 30' group headers
// over 'Pending Amt.') from lib/outstandingReportSteps (probed live 14-Dec-2026, FE_OS_044). Bills dated today are not used:
// the default slabs start at 1 day (FE_OS_044 CONFLICT note).
// TODO live: the check mark against the party in the ledger wise list (the row is clicked), the 'Ageing Analysis' button
// (F4 as rs.openAgeing).
// Destructive: creates one ledger and two sale bills in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing Analysis is not blank for a party opened from Receivable ledger wise (MB-35129)',
  { tag: ['@TC_CACC_048', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_048', createsData: true });
  const party = os.freshName('QA_Party_CACC_048');
  const bills: { no: string; amount: number; days: number; slab: [number, number] }[] = [
    { no: '', amount: 1000, days: 5, slab: [1, 30] },
    { no: '', amount: 500, days: 40, slab: [31, 60] },
  ];
  let grand = 0;

  // precondition data
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  bills[0].no = await rs.saleBillOn(app, party, bills[0].amount, bills[0].days, { create: true });
  bills[1].no = await rs.saleBillOn(app, party, bills[1].amount, bills[1].days);

  await test.step('1. Open Report > Outstanding Report > Receivable > Ledger Wise (Accounts tab)', async () => {
    await rs.openReport(app, 'receivable');
  });

  await test.step("2. Press Enter on the filter (F7 'Show All Ledger' if the list is empty)", async () => {
    expect(await rs.findParty(app, party), `${party} is in the Receivable list`).toBe(true);
  });

  await test.step('3. Place a check mark against QA_Party_Debtor and press Enter to open its ledger wise outstanding', async () => {
    await app.click(`xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`, { note: `Party ${party}` });
    await app.sleep(1);
    await app.press('Enter', { target: `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`, note: 'Bill-wise view' });
    await app.waitText('Due Date');
    await app.sleep(3);
    const g = await rs.readGrid(app);
    const rows = rs.billRows(g);
    for (const b of bills) expect(rows.some((r) => r.BillNo === b.no), `bill ${b.no} is pending`).toBe(true);
    grand = os.num(rs.totalRow(g)?.['col:Outstanding']);
    expect(grand, 'bill-wise Grand Total = 1,000 + 500').toBe(1500);
  });

  await test.step("4. Click 'Ageing Analysis' on the right side and click Ok on the slab popup", async () => {
    await rs.openAgeing(app);
    const ok = await rs.ageingOk(app);
    expect(ok.alerts, 'no alert on Ok').toEqual([]);
    expect(ok.stillOpen, 'the slab popup closed').toBe(false);
  });

  await test.step('5. Read the rows of the ageing view', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_048_ageing');
    await app.note(`Ageing columns: ${JSON.stringify(g.heads)}`);
    const rows = rs.billRows(g);
    expect(rows.length, 'the ageing view is not blank').toBeGreaterThan(0);
    for (const b of bills) {
      const r = rows.find((x) => x.BillNo === b.no);
      expect(r, `bill ${b.no} is listed in the ageing view`).toBeTruthy();
      const head = rs.bucketHead(g.heads, b.slab[0], b.slab[1]);
      expect(head, `the slab ${b.slab[0]}-${b.slab[1]} is a column`).toBeTruthy();
      expect(rs.bucketsWithAmount(r!, g.heads), `bill ${b.no} (${b.days} days) is only in ${b.slab[0]}-${b.slab[1]}`).toEqual([head]);
      expect(os.num(r![head!]), `bill ${b.no}: ${b.amount} in ${head}`).toBe(b.amount);
    }
    const t = rs.totalRow(g);
    expect(t, 'the ageing view has a Grand Total').toBeTruthy();
    const slabSum = rs.bucketHeads(g.heads).reduce((s, h) => s + os.num(t![h]), 0);
    expect(slabSum, 'its total equals the Grand Total of the bill-wise view').toBe(grand);
  });

  await os.home(app);
});
