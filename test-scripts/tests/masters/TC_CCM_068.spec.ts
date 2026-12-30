// TC_CCM_068: Group-wise Trial Balance totals reconcile with the allocations of the group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_068 (8. Analytical Trial Balance).
// Sheet: scenario "Verify group-wise totals"; steps "Review the Trial Balance by Cost Centre Group."; expected "Group totals reconcile with the allocations within that group."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000 with the Department and Zone splits.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Group-wise totals → payment 20,00,000 (Department + Zone) → TB of QA_CC_Department for the year: total period Dr = total allocated to the Department (Group report data) = total period Cr → the same for QA_CC_Zone → the screen shows the Department totals",
  { tag: ['@TC_CCM_068', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_068', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: a voucher allocated to both groups', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }, { group: cc.ZONE, rows: cc.ZONE_ROWS }]);
    });
    await test.step('1. Expected: each group total reconciles with its allocations', async () => {
      for (const g of [cc.DEPT, cc.ZONE]) {
        const t = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[g] })).Data!;
        const s = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[g] })).Data!.Groups.find((x) => x.GroupLinkid === ids[g]);
        await app.note(`${g}: TB period Dr ${t.TotalPeriodDr} Cr ${t.TotalPeriodCr}; allocated ${s?.Allocated}`);
        expect(r2(t.TotalPeriodDr), `${g}: Trial Balance debit = allocated`).toBe(r2(s?.Allocated ?? -1));
        expect(r2(t.TotalPeriodCr), `${g}: credit = debit`).toBe(r2(t.TotalPeriodDr));
      }
    });
    await test.step('2. The screen shows the Department totals', async () => {
      const t = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!;
      await cc.openReport(app, 'trialbalance', 'url');
      await cc.reportPick(app, 'group', cc.DEPT);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_068');
      expect(out.text, `total period debit ${cc.inr(t.TotalPeriodDr)}`).toContain(cc.inr(t.TotalPeriodDr));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
