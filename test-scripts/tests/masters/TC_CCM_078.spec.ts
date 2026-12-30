// TC_CCM_078: A saved allocation persists after a page refresh   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_078 (9. Negative, Security, and Data Integrity Testing).
// Sheet: scenario "Verify refresh and persistence"; steps "Save a voucher, refresh the page, and reopen it."; expected "Saved allocations persist correctly."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,078 (R&D 578, Store 500; Zone West 1,078).
// Destructive: saves one payment of 1,078 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Refresh and persistence → payment 1,078: Department R&D 578 / Store 500, Zone West 1,078 → F10 → browser refresh (F5) → Payment Voucher List → open it → F3 → Edit Allocation → the same rows in both groups",
  { tag: ['@TC_CCM_078', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_078', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Save a voucher with allocations', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_MANUAL, 1078, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 578 }, { centre: 'Store', amount: 500 }] }, { group: cc.ZONE, rows: [{ centre: 'West', amount: 1078 }] }]);
    });
    await test.step('2. Refresh the page', async () => {
      await app.page.reload();
      await app.sleep(6);
      await app.waitText('Net Sale');
    });
    await test.step('3. Reopen the voucher: the allocations persist', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,078.00');
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      const d = (await cc.allocRows(app)).map((r) => [r.centre, r.amount]);
      await cc.allocTab(app, cc.ZONE);
      const z = (await cc.allocRows(app)).map((r) => [r.centre, r.amount]);
      halt(app);
      await app.screenshot('TC_CCM_078');
      await app.note(`Department ${JSON.stringify(d)}; Zone ${JSON.stringify(z)}`);
      expect(d.sort()).toEqual([['R&D', 578], ['Store', 500]].sort());
      expect(z).toEqual([['West', 1078]]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
