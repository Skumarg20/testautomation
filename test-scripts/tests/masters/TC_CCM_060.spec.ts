// TC_CCM_060: Department report total for the 20,00,000 example is 20,00,000   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_060 (7. Cost Centre Reports).
// Sheet: scenario "Verify Department report totals"; steps "Review all Department allocations for the INR 20,00,000 example."; expected "The Department total is INR 20,00,000."; manual status: Pass.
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

test("Department report total → Department total noted (API) → payment 20,00,000 with Department and Zone splits → the Department total rose by 20,00,000 → Group report of QA_CC_Department shows the new total",
  { tag: ['@TC_CCM_060', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_060', createsData: true });
  test.setTimeout(15 * 60_000);
  let before = 0;
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: the Department total before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      before = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!.Groups.find((g) => g.GroupLinkid === ids[cc.DEPT])?.Allocated ?? 0;
    });
    await test.step('1. Save the 20,00,000 example', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }, { group: cc.ZONE, rows: cc.ZONE_ROWS }]);
    });
    await test.step('2. Expected: the Department total of the example is 20,00,000', async () => {
      const after = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!.Groups.find((g) => g.GroupLinkid === ids[cc.DEPT])?.Allocated ?? 0;
      await app.note(`Department total ${before} -> ${after}`);
      expect(Math.round((after - before) * 100) / 100, 'the example adds 20,00,000 to the Department').toBe(cc.AMOUNT);
      await cc.openReport(app, 'group', 'url');
      await cc.reportPick(app, 'group', cc.DEPT);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_060');
      expect(out.text, `the report shows the Department total ${cc.inr(after)}`).toContain(cc.inr(after));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
