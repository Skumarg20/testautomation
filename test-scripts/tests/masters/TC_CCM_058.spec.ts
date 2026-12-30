// TC_CCM_058: Cost Centre-wise report of R&D lists its transactions and total   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_058 (7. Cost Centre Reports).
// Sheet: scenario "Open individual Cost Centre report"; steps "Select a Cost Centre such as R&D."; expected "The report displays transactions and totals for that centre."; manual status: Pass.
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,058 (R&D 1,058).
// Destructive: saves one payment of 1,058 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Centre report → payment 1,058: R&D 1,058 → Cost Centre Report → Cost Centre = R&D → View → the voucher (number, 1,058.00) is listed and the total equals the R&D allocations (API)",
  { tag: ['@TC_CCM_058', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_058', createsData: true });
  test.setTimeout(15 * 60_000);
  let vno = 0;
  try {
    await test.step('Precondition: a voucher allocated to R&D', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1058, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 1058 }] }])).voucherLinkid;
    });
    await test.step('1. Select the Cost Centre R&D', async () => {
      await cc.openReport(app, 'centre');
      await cc.reportPick(app, 'centre', 'R&D');
    });
    await test.step('2. Expected: the transactions and total of R&D are displayed', async () => {
      const out = await cc.reportView(app);
      const ids = await cc.ensureKeyData(app, false);
      const d = (await cc.apiDetail(app, { from: cc.FY_FROM, to: cc.FY_TO, centre: ids['R&D'] })).Data!;
      const mine = d.Rows.find((r) => r.VoucherLinkid === vno);
      const total = Math.round(d.Rows.reduce((a, r) => a + r.Amount, 0) * 100) / 100;
      halt(app);
      await app.screenshot('TC_CCM_058');
      await app.note(`screen: ${out.text.slice(0, 600)}`);
      await app.note(`api: ${d.Rows.length} rows, total ${total}, mine ${JSON.stringify(mine)}`);
      expect(mine?.Amount, 'the voucher is in the R&D detail with 1,058').toBe(1058);
      expect(out.text, `voucher ${mine?.VoucherNo} is listed`).toContain(String(mine?.VoucherNo));
      expect(out.text, '1,058.00 is shown').toContain('1,058.00');
      expect(out.text, `the total ${cc.inr(total)} is shown`).toContain(cc.inr(total));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
