// FE_OS_071: Ageing by Due Date for a party with no Credit Days   (P3, Edge)
// Expected: a credit bill of 1,000 dated 40 days ago to a customer with Credit Days 0 has Due Date = bill date; with
//           Ageing on Due Date it is in the 31-60 bucket (a due date of 01-01-1900 would put it in the last bucket - a
//           defect); with 'Show Overdue Bill' = Yes the Overdue column shows 40; with No the column is hidden
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark", Remark "not understand the case").
// Applied: the sheet steps are rewritten as plain numbered steps (settings, the back-dated bill, the report, F4 > Due
// Date, the Overdue setting, what to read each time) in case_details.json FE_OS_071; each is a test.step below with the
// same number and words. Checks are unchanged.
// CONFLICT (sheet): api_rules / SaleChallanBill.cs say dueDate defaults to 1900-01-01 when null; voucher notes say it falls back to the
// entry date. The test expects the entry date (the sheet's expected result).
// Company QA GST Billing General; Sale BackDate Billing = Yes and the report's own Configuration 'Show Overdue Bill' (263) set by
// the test (put back to its first value at the end); a NEW Bill-By-Bill debtor per run (QA_Party_OS_N07_<run>, Credit Days 0).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
// Live 18-Dec-2026: the report's Configuration is the right-side panel 'Outstanding Configuration' (rows Party Address,
// Contact Phone, With/Without P.D.C, Show Overdue, Less Credit Note, Load Challans, Show Only Overdue Bills, Party Wise
// Total, Station). The sheet's 'Show Overdue Bill' is the app's row 'Show Overdue' (exact label; not the filter 'Show
// Only Overdue Bills'). Reviewer note: the app label is 'Show Overdue'. It ends as No (its first value).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const overdue = (h: string) => /overdue|outstanding\s*days/i.test(h);

test('Due-date ageing with Credit Days 0 → new debtor → bill 1,000 dated today-40 → Outstanding bill-wise → F4 Due Date → OK → bill in 31-60 → Show Overdue Bill = Yes → Overdue 40 → No → Overdue hidden',
  { tag: ['@FE_OS_071', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_071', createsData: true });
  const party = os.freshName('QA_Party_OS_N07');
  let bill = '';
  let g: rs.Grid;
  let overdueBefore = '';

  await test.step("1. Open company QA GST Billing General; in Control Room set 'Sale BackDate Billing' = Yes", async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Sale BackDate Billing = Yes');
  });

  await test.step('2. Sale > Bill > Create: new customer QA_Party_OS_N07_<run> (F2; Sundry Debtors, Bill By Bill, Credit Days 0); Bill Date = today - 40 days; item QA_Item_Exempt Qty 20 Rate 50 (1,000); save as credit (Mode Of Payment SAVE with no cash)', async () => {
    bill = await rs.saleBillOn(app, party, 1000, 40, { create: true });
  });

  await test.step('3. Open Outstanding Receivable Ledger Wise (Alt+O), search the customer, Enter: the bill row shows Due Date = the bill date (today - 40), not 01-01-1900', async () => {
    await rs.billWise(app, party);
    g = await rs.readGrid(app);
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    await app.note(`RECORD: Due Date shown ${row?.['col:DueDate']}`);
    expect(row?.['col:DueDate'], 'due date = bill date (+0), not 01-01-1900').toBe(rs.daysAgo(40));
  });

  await test.step('4. Press F4 (Ageing Analysis), choose Due Date, press OK: the 1,000 is in the 31-60 bucket only (not the last bucket)', async () => {
    await rs.openAgeing(app);
    await rs.ageingBasis(app, 'Due Date');
    await rs.ageingOk(app);
    g = await rs.readGrid(app);
    await app.screenshot('FE_OS_071_ageing');
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(rs.bucketsWithAmount(row!, g.heads), 'by Due Date: 31-60 (not the last bucket)').toEqual([rs.bucketHead(g.heads, 31, 60)]);
  });

  await test.step("5. In the bill-wise view press Configuration (Outstanding Configuration window): set 'Show Overdue Bill' = Yes, Save; open the customer's bill-wise view again: the Overdue column shows 40 for the bill", async () => {
    // live 17-Dec-2026: 'Show Overdue Bill' (263) is not a Control Room row; it is in the report's own Configuration window
    await rs.billWise(app, party);
    overdueBefore = await rs.setReportConfig(app, 'Show Overdue', 'Yes');
    await rs.billWise(app, party);
    g = await rs.readGrid(app);
    await app.screenshot('FE_OS_071_overdue');
    const head = g.heads.find(overdue);
    expect(head, 'Overdue column shown').toBeTruthy();
    const row = rs.billRows(g).find((r) => r.BillNo === bill);
    expect(os.num(row![head!]), 'Overdue = 40').toBe(40);
  });

  await test.step("6. Configuration again: set 'Show Overdue Bill' = No, Save; open the bill-wise view again: the Overdue column is not shown", async () => {
    await rs.setReportConfig(app, 'Show Overdue', 'No');
    await rs.billWise(app, party);
    g = await rs.readGrid(app);
    expect(g.heads.some(overdue), 'Overdue column hidden').toBe(false);
    if (/^yes$/i.test(overdueBefore)) await rs.setReportConfig(app, 'Show Overdue', overdueBefore);   // put back
    await rs.home(app);
  });
});
