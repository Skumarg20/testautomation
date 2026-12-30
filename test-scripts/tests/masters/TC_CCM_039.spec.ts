// TC_CCM_039: One amount allocated over several centres of a group: each centre gets its part   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_039 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Allocate amount to multiple centres"; steps "Allocate a voucher amount across multiple Cost Centres in the same group."; expected "Each centre receives the specified allocation."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Multiple centres → payment QA_CC_Salary_Expense 20,00,000 → Department: R&D 6,00,000, Accounts 1,50,000, Support 3,00,000, Product Divisions 6,00,000, Store 3,50,000 → Submit → F10 → each centre saved with its amount",
  { tag: ['@TC_CCM_039', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_039', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Allocate 20,00,000 across the five Department centres', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
    });
    await test.step('2. Save the voucher', async () => {
      const s = await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }]);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      await app.screenshot('TC_CCM_039');
      await app.note(`saved: ${JSON.stringify(items.map((i) => [i.costCentreLinkid, i.amount]))}`);
      for (const [i, c] of cc.DEPT_CENTRES.entries()) {
        expect(items.find((x) => x.costCentreLinkid === ids[c])?.amount, `Expected: ${c} receives ${cc.DEPT_AMOUNTS[i]}`).toBe(cc.DEPT_AMOUNTS[i]);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
