// TC_CCM_070: Analytical allocations reconcile with the general ledger without extra entries   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_070 (8. Analytical Trial Balance).
// Sheet: scenario "Reconcile analytical and general ledgers"; steps "Compare analytical allocation totals with the underlying general-ledger entries."; expected "Analytical allocations reconcile without creating duplicate accounting entries."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 70,070 (Department and Zone).
// Destructive: saves one payment of 70,070 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Reconcile analytical and general ledgers → GL balance of QA_CC_Salary_Expense and TB (Department, Zone) noted → payment 70,070: Department R&D 70,070, Zone South 70,070 → GL +70,070 once; Department TB +70,070 and Zone TB +70,070 each = the GL change",
  { tag: ['@TC_CCM_070', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_070', createsData: true });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  let ids: Record<string, number> = {};
  let gl = 0;
  let b: Record<string, number> = {};
  try {
    await test.step('Precondition: GL balance and analytical debits before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      gl = await cc.ledgerBal(app, cc.LEDGER_MANUAL);
      for (const g of [cc.DEPT, cc.ZONE]) b[g] = row((await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[g] })).Data!, cc.LEDGER_MANUAL)?.PeriodDr ?? 0;
    });
    await test.step('1. Save a voucher allocated to both groups', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, 70070, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 70070 }] }, { group: cc.ZONE, rows: [{ centre: 'South', amount: 70070 }] }]);
    });
    await test.step('2. Expected: analytical = general ledger, no duplicate entries', async () => {
      const glA = await cc.ledgerBal(app, cc.LEDGER_MANUAL);
      const dGl = r2(glA - gl);
      await app.note(`GL ${gl} -> ${glA} (+${dGl})`);
      expect(dGl, 'the general ledger moves by the voucher once').toBe(70070);
      for (const g of [cc.DEPT, cc.ZONE]) {
        const a = row((await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[g] })).Data!, cc.LEDGER_MANUAL)?.PeriodDr ?? 0;
        await app.note(`${g}: analytical debit ${b[g]} -> ${a}`);
        expect(r2(a - b[g]), `${g}: the analytical debit equals the GL change`).toBe(dGl);
      }
      await app.screenshot('TC_CCM_070');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
