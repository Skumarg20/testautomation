// TC_CACC_049: Outstanding Receivable lists bills in bill date / due date order   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: support:cluster:balance_outstanding:outstanding:3.
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_049_<time>, in place of the shared
// QA_Party_Debtor, Credit Days 0) with three pending credit sale bills entered out of date order: first 1,000 dated the
// 10th, then 500 dated the 1st, then 300 dated the 20th of the PREVIOUS month (all three dates are in the past; the 20th of
// this month can be in the future). Grand Total 1,800.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Sale BackDate Billing = Yes for the
// back-dated bills (put back after the test). QUESTION: in April the previous month is in the previous financial year.
// QUESTION (sheet: UNVERIFIED): the default sort key (bill date vs due date); with Credit Days 0 both give the same order.
// Destructive: creates one ledger and three sale bills in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import { dmy, parseDay, today } from '../../lib/render';

test('Outstanding Receivable lists bills in bill date / due date order',
  { tag: ['@TC_CACC_049', '@p3', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_049', createsData: true });
  const party = os.freshName('QA_Party_CACC_049');
  const t = today();
  const day = (d: number) => new Date(t.getFullYear(), t.getMonth() - 1, d);
  const back = (d: number) => Math.round((t.getTime() - day(d).getTime()) / 86400000);
  // entry order: the 10th, the 1st, the 20th
  const bills = [{ d: 10, amount: 1000, no: '' }, { d: 1, amount: 500, no: '' }, { d: 20, amount: 300, no: '' }];
  let rows: { BillNo: string; BillDate: string; DueDate: string }[] = [];

  // precondition data
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  for (const [i, b] of bills.entries()) b.no = await rs.saleBillOn(app, party, b.amount, back(b.d), { create: i === 0 });

  await test.step('1. Open Report > Outstanding Report > Receivable > Ledger Wise (Accounts tab)', async () => {
    await rs.openReport(app, 'receivable');
  });

  await test.step("2. Press Enter on the filter (F7 'Show All Ledger' if the list is empty)", async () => {
    expect(await rs.findParty(app, party), `${party} is in the Receivable list`).toBe(true);
  });

  await test.step('3. Select QA_Party_Debtor and press Enter to open the bill-wise view', async () => {
    const cellX = `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`;
    await app.click(cellX, { note: `Party ${party}` });
    await app.press('Enter', { target: cellX, note: 'Bill-wise view' });
    await app.waitText('Due Date');
    await app.sleep(3);
    await app.waitText(`${party}- Outstanding`, { note: "the bill-wise view is the party's" });
  });

  await test.step('4. Read the Bill No, Bill Date and Due Date columns from top to bottom', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_049');
    rows = rs.billRows(g).map((r) => ({ BillNo: r.BillNo, BillDate: r['col:BillDate'] || '', DueDate: r['col:DueDate'] || '' }));
    await app.note(`Bill-wise rows top to bottom: ${JSON.stringify(rows)}`);
    expect(rows.map((r) => r.BillNo), 'rows are in ascending Bill Date order (1st, 10th, 20th) whatever the entry order')
      .toEqual([1, 10, 20].map((d) => bills.find((b) => b.d === d)!.no));
    expect(rows.map((r) => r.BillDate), 'their Bill Dates').toEqual([1, 10, 20].map((d) => dmy(day(d))));
    for (const r of rows) expect(parseDay(r.DueDate), `bill ${r.BillNo} shows its Due Date`).toBeTruthy();
    const due = rows.map((r) => parseDay(r.DueDate)!.getTime());
    expect(due, 'no row is out of sequence (Due Dates ascending)').toEqual([...due].sort((x, y) => x - y));
    const total = os.num(rs.totalRow(g)?.['col:Outstanding']);
    expect(total, 'Grand Total equals the sum of the three bills (1,000 + 500 + 300)').toBe(1800);
  });

  await os.home(app);
});
