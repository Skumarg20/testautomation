// TC_CCM_046: Editing a saved allocation updates the voucher and the report   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_046 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Edit saved voucher allocation"; steps "Modify an existing voucher's allocation and save it."; expected "The updated allocation is reflected in the voucher and reports."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,046 (R&D 646, Store 400 -> R&D 300, Store 746).
// Destructive: saves and edits one payment of 1,046 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b7)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Edit a saved allocation → payment 1,046: R&D 646, Store 400 → reopen → F3 → Edit Allocation → R&D 300, Store 746 → Submit → F10 → the voucher (API) and the Cost Centre-wise report of R&D show 300",
  { tag: ['@TC_CCM_046', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_046', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  let vno = 0;
  try {
    await test.step('Precondition: a saved voucher with allocations', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1046, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 646 }, { centre: 'Store', amount: 400 }] }])).voucherLinkid;
    });
    await test.step("1. Modify the voucher's allocation and save it", async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,046.00');
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      await cc.allocSetRow(app, rows.findIndex((r) => r.centre === 'R&D'), { amount: 300 });
      await cc.allocSetRow(app, rows.findIndex((r) => r.centre === 'Store'), { amount: 746 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      await app.note(`update: ${s.said}`);
      expect(s.ok, `saved (${s.said})`).toBe(true);
    });
    await test.step('2. Expected: the voucher and the report show the updated allocation', async () => {
      const items = await cc.apiVoucherAllocation(app, vno);
      await app.note(`voucher ${vno}: ${JSON.stringify(items.map((i) => [i.costCentreLinkid, i.amount]))}`);
      expect(items.map((i) => [i.costCentreLinkid, i.amount]).sort()).toEqual([[ids['R&D'], 300], [ids['Store'], 746]].sort());
      const d = await cc.apiDetail(app, { centre: ids['R&D'] });
      const mine = (d.Data?.Rows ?? []).filter((r) => r.VoucherLinkid === vno);
      expect(mine.map((r) => r.Amount), 'the Cost Centre-wise report of R&D shows 300 for the voucher').toEqual([300]);
      const shown = await cc.reportCentre(app, 'R&D');
      halt(app);
      await app.screenshot('TC_CCM_046_report');
      expect(shown, `the report screen lists voucher ${mine[0]?.VoucherNo}`).toContain(String(mine[0]?.VoucherNo ?? 'none'));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
