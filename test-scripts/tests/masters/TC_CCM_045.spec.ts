// TC_CCM_045: A saved voucher reopens with its allocation   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_045 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Reopen saved voucher"; steps "Open an existing voucher containing Cost Centre allocations."; expected "Previously saved allocations are displayed correctly."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,045 (R&D 645, Store 400).
// Destructive: saves one payment of 1,045 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b8)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Reopen a saved voucher → payment QA_CC_Salary_Expense 1,045: R&D 645, Store 400 → saved → Payment Voucher List → open it → Modify (F3) → Edit Allocation → R&D 645 and Store 400 shown",
  { tag: ['@TC_CCM_045', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_045', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('Precondition: a saved voucher with allocations', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_MANUAL, 1045, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 645 }, { centre: 'Store', amount: 400 }] }]);
    });
    await test.step('1. Open the existing voucher and its allocation', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,045.00');
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
    });
    await test.step('2. Expected: the saved allocation is displayed', async () => {
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      halt(app);
      await app.screenshot('TC_CCM_045');
      await app.note(`shown: ${JSON.stringify(rows.map((r) => [r.centre, r.amount]))}`);
      expect(rows.map((r) => [r.centre, r.amount]).sort()).toEqual([['R&D', 645], ['Store', 400]].sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
