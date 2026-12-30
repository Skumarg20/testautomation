// TC_CCM_061: Zone report total for the same voucher is 20,00,000 on its own   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_061 (7. Cost Centre Reports).
// Sheet: scenario "Verify Zone report totals"; steps "Review all Zone allocations for the same voucher."; expected "The Zone total is INR 20,00,000 independently of the Department total."; manual status: Pass.
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000 with the Department and Zone key-data splits.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Zone report total → Department and Zone totals noted (API) → payment 20,00,000 with both splits → Zone +20,00,000 and Department +20,00,000 (each on its own) → Group report of QA_CC_Zone shows the Zone total, not 40,00,000 combined",
  { tag: ['@TC_CCM_061', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_061', createsData: true });
  test.setTimeout(15 * 60_000);
  let b: Record<number, number> = {};
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: the group totals before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      for (const g of (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO })).Data!.Groups) b[g.GroupLinkid] = g.Allocated;
    });
    await test.step('1. Save the voucher allocated to both groups', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }, { group: cc.ZONE, rows: cc.ZONE_ROWS }]);
    });
    await test.step('2. Expected: the Zone total is 20,00,000 independently of the Department', async () => {
      const a: Record<number, number> = {};
      const sum = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO })).Data!;
      for (const g of sum.Groups) a[g.GroupLinkid] = g.Allocated;
      const dz = Math.round(((a[ids[cc.ZONE]] ?? 0) - (b[ids[cc.ZONE]] ?? 0)) * 100) / 100;
      const dd = Math.round(((a[ids[cc.DEPT]] ?? 0) - (b[ids[cc.DEPT]] ?? 0)) * 100) / 100;
      await app.note(`Zone +${dz}, Department +${dd}; groups ${JSON.stringify(sum.Groups)}`);
      expect(dz, 'Zone +20,00,000').toBe(cc.AMOUNT);
      expect(dd, 'Department +20,00,000 on its own').toBe(cc.AMOUNT);
      await cc.openReport(app, 'group', 'url');
      await cc.reportPick(app, 'group', cc.ZONE);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_061');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(out.text, `the Zone total ${cc.inr(a[ids[cc.ZONE]])} is shown`).toContain(cc.inr(a[ids[cc.ZONE]]));
      expect(out.text, 'the Department total is not added in').not.toContain(cc.inr(a[ids[cc.ZONE]] + a[ids[cc.DEPT]]));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
