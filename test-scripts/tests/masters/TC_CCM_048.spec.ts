// TC_CCM_048: Split equally of 1,000 over three centres rounds to 333.33 / 333.33 / 333.34 and reconciles   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_048 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify rounding precision"; steps "Allocate amounts that result in fractional currency values or rounding differences."; expected "Currency precision is handled consistently and valid totals reconcile."; manual status: (none).
// Rule (code): amounts are rounded to the company decimals and the last row takes the difference (CostCentreAllocationRules.Split).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,000.
// Destructive: saves one payment of 1,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Rounding → payment QA_CC_Salary_Expense 1,000 → Department rows R&D, Accounts, Support → Split equally → 333.33 / 333.33 / 333.34 (33.33 / 33.33 / 33.34 %), pending 0 → Submit → F10 → saved rows add up to 1,000.00",
  { tag: ['@TC_CCM_048', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_048', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Allocate 1,000 equally over three centres', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D' }, { centre: 'Accounts' }, { centre: 'Support' }]);
      await cc.allocSplitEqually(app);
    });
    await test.step('2. Expected: precision handled consistently, the total reconciles', async () => {
      const rows = await cc.allocRows(app);
      const st = await cc.allocState(app);
      halt(app);
      await app.screenshot('TC_CCM_048');
      await app.note(`rows: ${JSON.stringify(rows.map((r) => [r.centre, r.pct, r.amount]))}; ${st.text.slice(0, 120)}`);
      expect(rows.map((r) => r.amount)).toEqual([333.33, 333.33, 333.34]);
      expect(rows.map((r) => r.pct)).toEqual([33.33, 33.33, 33.34]);
      expect(st.pending, 'pending 0').toBe(0);
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      expect(Math.round(items.reduce((a, i) => a + i.amount, 0) * 100) / 100, 'saved rows add up to 1,000.00').toBe(1000);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
