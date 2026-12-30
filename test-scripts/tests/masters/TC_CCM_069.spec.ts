// TC_CCM_069: Ledger search in the Trial Balance shows that ledger with its analytical balance   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_069 (8. Analytical Trial Balance).
// Sheet: scenario "Verify ledger-wise totals"; steps "Review the analytical Trial Balance by ledger."; expected "Ledger-level analytical balances are displayed correctly."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 2,069 on QA_CC_Salary_Prealloc (defaults).
// Destructive: saves one payment of 2,069 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Ledger-wise totals → payment QA_CC_Salary_Prealloc 2,069 (defaults) → TB of QA_CC_Department, Search Ledger \"Prealloc\" → only matching ledgers; QA_CC_Salary_Prealloc period Dr = its Department allocations (report data) → the screen shows that row",
  { tag: ['@TC_CCM_069', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_069', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: a voucher on the preallocated ledger', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_PRE, 2069);
    });
    await test.step('1. Expected: the ledger-level analytical balance is right', async () => {
      const t = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], search: 'Prealloc' })).Data!;
      const s = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], ledger: ids[cc.LEDGER_PRE] })).Data!.Groups.find((x) => x.GroupLinkid === ids[cc.DEPT]);
      await app.note(`rows ${JSON.stringify(t.Rows)}; allocated ${s?.Allocated}`);
      expect(t.Rows.every((r) => /Prealloc/i.test(r.LedgerName)), 'only ledgers matching the search').toBe(true);
      expect(r2(row(t, cc.LEDGER_PRE)?.PeriodDr ?? -1), 'period debit = the allocations of the ledger').toBe(r2(s?.Allocated ?? -2));
    });
    await test.step('2. The screen with the ledger search', async () => {
      const t = (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], search: 'Prealloc' })).Data!;
      await cc.openReport(app, 'trialbalance', 'url');
      await cc.reportPick(app, 'group', cc.DEPT);
      await app.fill('input#txtCcLedgerSearch', 'Prealloc', { note: 'Search Ledger: Prealloc' });
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_069');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(out.text, 'the ledger is shown').toContain(cc.LEDGER_PRE);
      expect(out.text, 'other expense ledgers are not').not.toContain(cc.LEDGER_MANUAL);
      expect(out.text, `its period debit ${cc.inr(row(t, cc.LEDGER_PRE)!.PeriodDr)}`).toContain(cc.inr(row(t, cc.LEDGER_PRE)!.PeriodDr));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
