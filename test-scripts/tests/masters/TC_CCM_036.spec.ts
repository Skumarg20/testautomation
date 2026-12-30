// TC_CCM_036: A preallocated ledger opens the popup with its default centres, percentages and amounts   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_036 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify preallocated percentages"; steps "Select a ledger configured for preallocation."; expected "Default Cost Centres, percentages, and calculated amounts are displayed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %).
// Destructive: none: the payment is typed and left unsaved (the ensure-steps make the QA data only when absent).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Preallocated percentages → payment QA_CC_Salary_Prealloc 1,00,000 → Enter → Department on with R&D 30 % 30,000, Accounts 7.5 % 7,500, Support 15 % 15,000, Product Divisions 30 % 30,000, Store 17.5 % 17,500",
  { tag: ['@TC_CCM_036', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_036', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Select the ledger configured for preallocation (payment 1,00,000)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_PRE, 100000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
    });
    await test.step('2. Expected: default centres, percentages and calculated amounts are displayed', async () => {
      const t = await cc.allocToggles(app);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      halt(app);
      await app.screenshot('TC_CCM_036');
      await app.note(`rows: ${JSON.stringify(rows.map((r) => [r.centre, r.pct, r.amount]))}`);
      expect(t[cc.DEPT], 'Department switched on').toBe(true);
      expect(rows.map((r) => [r.centre, r.pct, r.amount]).sort()).toEqual(cc.DEPT_CENTRES.map((c, i) => [c, cc.DEPT_PCTS[i], cc.DEPT_PCTS[i] * 1000]).sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
