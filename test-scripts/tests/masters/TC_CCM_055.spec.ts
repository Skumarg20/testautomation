// TC_CCM_055: Allocations stay with their own vouchers   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_055 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify allocation isolation between vouchers"; steps "Create two vouchers with different allocations and review each."; expected "Allocations remain associated with their respective vouchers."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); two payments: 1,055 (R&D) and 2,055 (Store).
// Destructive: saves two payments (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b8)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Allocation isolation → payment 1,055: R&D 1,055 → payment 2,055: Store 2,055 → each voucher has only its own allocation (API) → reopening the first shows R&D 1,055",
  { tag: ['@TC_CCM_055', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_055', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Create two vouchers with different allocations', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      const v1 = await cc.payment(app, cc.LEDGER_MANUAL, 1055, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 1055 }] }]);
      const v2 = await cc.payment(app, cc.LEDGER_MANUAL, 2055, [{ group: cc.DEPT, rows: [{ centre: 'Store', amount: 2055 }] }]);
      const a1 = await cc.apiVoucherAllocation(app, v1.voucherLinkid);
      const a2 = await cc.apiVoucherAllocation(app, v2.voucherLinkid);
      await app.note(`v1 ${v1.voucherLinkid}: ${JSON.stringify(a1.map((i) => [i.costCentreLinkid, i.amount]))}; v2 ${v2.voucherLinkid}: ${JSON.stringify(a2.map((i) => [i.costCentreLinkid, i.amount]))}`);
      expect(v1.voucherLinkid, 'two different vouchers').not.toBe(v2.voucherLinkid);
      expect(a1.map((i) => [i.costCentreLinkid, i.amount]), 'voucher 1: R&D 1,055 only').toEqual([[ids['R&D'], 1055]]);
      expect(a2.map((i) => [i.costCentreLinkid, i.amount]), 'voucher 2: Store 2,055 only').toEqual([[ids['Store'], 2055]]);
    });
    await test.step('2. Reopen the first voucher: its own allocation', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,055.00');
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      halt(app);
      await app.screenshot('TC_CCM_055');
      expect(rows.map((r) => [r.centre, r.amount])).toEqual([['R&D', 1055]]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
