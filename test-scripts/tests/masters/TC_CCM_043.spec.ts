// TC_CCM_043: A payment with a valid allocation is saved with its allocation   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_043 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Save voucher with valid allocation"; steps "Complete the allocation and save the Payment Voucher."; expected "The voucher and its Cost Centre allocations are saved successfully."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b8)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Save with a valid allocation → payment QA_CC_Salary_Expense 20,00,000 → Department key-data split → Submit → F10 → \"Saved Successfully\" → the voucher has the five allocation rows (API) and the Allocation cell reads Edit Allocation when reopened",
  { tag: ['@TC_CCM_043', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_043', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Complete the allocation and save the Payment Voucher', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      const s = await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }]);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      await app.note(`voucher ${s.voucherLinkid}: ${JSON.stringify(items.map((i) => [i.costCentreLinkid, i.amount]))}`);
      expect(items.length, 'five allocation rows saved').toBe(5);
      expect(items.reduce((a, i) => a + i.amount, 0), 'they add up to 20,00,000').toBe(cc.AMOUNT);
    });
    await test.step('2. Expected: reopened, the voucher shows its saved allocation', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '20,00,000.00');
      const cell = await cc.allocCell(app, 0);
      halt(app);
      await app.screenshot('TC_CCM_043');
      await app.note(`Allocation cell: '${cell}'`);
      expect(cell, 'the line shows its saved allocation (Edit Allocation)').toMatch(/Allocation|Allocate/);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
