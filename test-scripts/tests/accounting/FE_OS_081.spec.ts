// FE_OS_081: A pending sale challan (not billed) is not in the receivable outstanding   (P3, Edge)
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark"), Remark
// "Not Valid (Challan does not show in outstanding)". The old expected result ("code writes an Outstanding row for a
// challan; record whether it appears") is not valid. Applied: the reviewer's fact is now the expected result and a real
// check - after a 1,000 sale challan to a new customer (no bill), the Outstanding Receivable report has nothing for it:
// the customer is not listed, or (if listed) has no row with the challan number and no balance.
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with one sale challan of 1,000 (no bill).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Sale challan is not in the outstanding → new debtor → Sale Challan 1,000 → Save → challan number given → Outstanding Receivable (Alt+O) → the customer / challan is not listed (reviewer)',
  { tag: ['@FE_OS_081', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_081', createsData: true });
  const party = os.freshName('QA_Party_OS_081');
  let no = '';

  await test.step("1. Open company QA GST Billing General; in Control Room set 'Sale Challan' = Yes (sheet precondition: Sale Challan enabled)", async () => {
    await app.useCompany(os.COMPANY);
    // live 17-Dec-2026: Alt+C did nothing in this company (Sale Challan off); put back after the test
    await app.ensureSetting('Sale Challan = Yes');
  });

  await test.step('2. Sale > Challan > Create (Alt+C): new customer QA_Party_OS_081_<run> (F2 in Select Party; Sundry Debtors, Bill By Bill), item QA_Item_Exempt Qty 20 Rate 50 (1,000) > F10 Save; note the Challan No.', async () => {
    no = await rs.saleChallan(app, party, 1000);
    expect(no, 'the challan is saved with a number').not.toBe('');
  });

  await test.step('3. Open Outstanding Receivable Ledger Wise (Alt+O) and search the customer', async () => {
    await rs.openReport(app, 'receivable');
  });

  await test.step('4. Check: the challan does not show in the outstanding - the customer is not listed, or its bill-wise view has no row for the challan and no balance', async () => {
    const listed = await rs.findParty(app, party);
    let rows: rs.GridRow[] = [];
    let balance = '';
    if (listed) {
      balance = await rs.listBalance(app, party);
      await rs.billWise(app, party);
      rows = rs.billRows(await rs.readGrid(app));
    }
    await app.screenshot('FE_OS_081');
    await app.note(`Challan ${no}: party listed ${listed}; balance '${balance}'; rows ${JSON.stringify(rows.map((r) => `${r.BillNo} ${r['col:Outstanding']}`))}`);
    expect(rows.filter((r) => r.BillNo === no), 'no outstanding row for the challan').toHaveLength(0);
    expect(rows.reduce((s, r) => s + os.num(r['col:Outstanding']), 0), 'nothing outstanding for the customer').toBe(0);
    expect(os.num(balance), 'customer balance in the list is 0 (or not listed)').toBe(0);
    await rs.home(app);
  });
});
