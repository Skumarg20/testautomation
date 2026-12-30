// TC_CCM_067: Centre-wise Trial Balance moves by exactly what is allocated to that centre   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_067 (8. Analytical Trial Balance).
// Sheet: scenario "Verify centre-wise balances"; steps "Select a Cost Centre and review its ledger balances."; expected "Balances reflect the transactions allocated to that centre."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000 with the Department key-data split.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Centre-wise balances → TB of QA_CC_Department / R&D noted (API) → payment 20,00,000 with R&D 6,00,000 → QA_CC_Salary_Expense period Dr +6,00,000 and Cash period Cr +6,00,000 for R&D → the screen (group + R&D) shows the same row values",
  { tag: ['@TC_CCM_067', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_067', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  let b: cc.Tb;
  try {
    await test.step('Precondition: the R&D Trial Balance before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      b = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], centre: ids['R&D'] })).Data!;
    });
    await test.step('1. Save a voucher with R&D 6,00,000', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }]);
    });
    await test.step('2. Expected: the R&D balances reflect what was allocated to R&D', async () => {
      const a = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], centre: ids['R&D'] })).Data!;
      const dDr = r2((row(a, cc.LEDGER_MANUAL)?.PeriodDr ?? 0) - (row(b, cc.LEDGER_MANUAL)?.PeriodDr ?? 0));
      const dCr = r2((row(a, cc.CASH)?.PeriodCr ?? 0) - (row(b, cc.CASH)?.PeriodCr ?? 0));
      await app.note(`R&D: expense Dr +${dDr}, Cash Cr +${dCr}; rows ${JSON.stringify(a.Rows)}`);
      expect(dDr, 'expense debit +6,00,000').toBe(600000);
      expect(dCr, 'cash credit +6,00,000').toBe(600000);
      await cc.openReport(app, 'trialbalance', 'url');
      await cc.reportPick(app, 'group', cc.DEPT);
      await cc.reportPick(app, 'centre', 'R&D');
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_067');
      await app.note(`screen: ${out.text.slice(0, 600)}`);
      const e = row(a, cc.LEDGER_MANUAL)!;
      expect(out.text, `the expense period debit ${cc.inr(e.PeriodDr)} is shown`).toContain(cc.inr(e.PeriodDr));
      expect(out.text, `the total period debit ${cc.inr(a.TotalPeriodDr)} is shown`).toContain(cc.inr(a.TotalPeriodDr));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
