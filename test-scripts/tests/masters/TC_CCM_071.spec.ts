// TC_CCM_071: Date-wise Trial Balance: only the period is in Period, earlier days go to Opening   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_071 (8. Analytical Trial Balance).
// Sheet: scenario "Verify date-wise Trial Balance"; steps "Select a date range and review analytical balances."; expected "Only transactions within the selected period are included, subject to opening-balance rules."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 71,071 (R&D) dated today.
// Destructive: saves one payment of 71,071 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Date-wise TB → payment 71,071 today (R&D) → TB FY start..yesterday: unchanged by it → TB today..today: Period includes 71,071 and Opening = the closing of FY start..yesterday → the screen with From = To = today shows the period debit",
  { tag: ['@TC_CCM_071', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_071', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  let early: cc.Tb;
  const today = cc.ymd(0);
  const yday = cc.ymd(-1);
  try {
    await test.step('Precondition: the earlier-period Trial Balance', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      early = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: yday, group: ids[cc.DEPT] })).Data!;
    });
    await test.step('1. Save a voucher today', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, 71071, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 71071 }] }]);
    });
    await test.step('2. Expected: only the selected period is included; earlier days are the opening', async () => {
      const earlyAfter = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: yday, group: ids[cc.DEPT] })).Data!;
      const day = (await cc.apiTrialBalance(app, { from: today, to: today, group: ids[cc.DEPT] })).Data!;
      const e0 = row(early, cc.LEDGER_MANUAL);
      const ea = row(earlyAfter, cc.LEDGER_MANUAL);
      const d = row(day, cc.LEDGER_MANUAL)!;
      await app.note(`earlier ${JSON.stringify(e0)} / after ${JSON.stringify(ea)}; today ${JSON.stringify(d)}`);
      expect(r2(ea?.ClosingDr ?? 0), 'the earlier period is not changed by today\'s voucher').toBe(r2(e0?.ClosingDr ?? 0));
      expect(d.PeriodDr, 'today\'s period includes the voucher').toBeGreaterThanOrEqual(71071);
      expect(r2(d.OpeningDr - d.OpeningCr), 'opening = closing of the earlier days').toBe(r2((ea?.ClosingDr ?? 0) - (ea?.ClosingCr ?? 0)));
      const [y, m, dd] = today.split('-');
      await cc.openReport(app, 'trialbalance', 'url');
      await cc.reportDate(app, 'From', `${dd}/${m}/${y}`);
      await cc.reportDate(app, 'To', `${dd}/${m}/${y}`);
      await cc.reportPick(app, 'group', cc.DEPT);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_071');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(out.text, `today's period debit ${cc.inr(d.PeriodDr)} is shown`).toContain(cc.inr(d.PeriodDr));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
