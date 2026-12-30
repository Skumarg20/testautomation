// TC_CCM_072: Debit and credit presentation follows Trial Balance rules   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_072 (8. Analytical Trial Balance).
// Sheet: scenario "Verify debit/credit presentation"; steps "Review Cost Centre balances for debit and credit ledger activity."; expected "Debit and credit balances follow existing Trial Balance presentation rules."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 72,072 (Store).
// Destructive: saves one payment of 72,072 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Debit / credit presentation → payment 72,072 (Store) → TB of QA_CC_Department / Store: the expense on the Dr side, Cash on the Cr side; no row has both a Dr and a Cr closing; totals Dr = Cr for opening, period and closing → the screen shows Dr and Cr columns",
  { tag: ['@TC_CCM_072', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_072', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: a voucher allocated to Store', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_MANUAL, 72072, [{ group: cc.DEPT, rows: [{ centre: 'Store', amount: 72072 }] }]);
    });
    await test.step('1. Expected: Dr / Cr follow the Trial Balance rules', async () => {
      const t = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], centre: ids['Store'] })).Data!;
      await app.note(`rows ${JSON.stringify(t.Rows)}; totals ${JSON.stringify({ ...t, Rows: undefined })}`);
      const e = row(t, cc.LEDGER_MANUAL)!;
      const c = row(t, cc.CASH)!;
      expect(e.ClosingDr, 'expense closing on the Dr side').toBeGreaterThan(0);
      expect(e.ClosingCr, 'expense has no Cr closing').toBe(0);
      expect(c.ClosingCr, 'cash closing on the Cr side').toBeGreaterThan(0);
      expect(c.ClosingDr, 'cash has no Dr closing').toBe(0);
      expect(t.Rows.every((r) => !(r.ClosingDr > 0 && r.ClosingCr > 0)), 'no row closes on both sides').toBe(true);
      expect(r2(t.TotalOpeningDr), 'opening Dr = Cr').toBe(r2(t.TotalOpeningCr));
      expect(r2(t.TotalPeriodDr), 'period Dr = Cr').toBe(r2(t.TotalPeriodCr));
      expect(r2(t.TotalClosingDr), 'closing Dr = Cr').toBe(r2(t.TotalClosingCr));
    });
    await test.step('2. The screen shows Debit and Credit columns', async () => {
      await cc.openReport(app, 'trialbalance', 'url');
      await cc.reportPick(app, 'group', cc.DEPT);
      await cc.reportPick(app, 'centre', 'Store');
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_072');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(out.text, 'Debit / Dr column').toMatch(/Debit|Dr/);
      expect(out.text, 'Credit / Cr column').toMatch(/Credit|Cr/);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
