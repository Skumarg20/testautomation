// TC_CCM_041: 30 % / 20 % / 50 % of 20,00,000 gives 6,00,000 / 4,00,000 / 10,00,000   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_041 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify percentage calculation"; steps "Allocate INR 20,00,000 using percentages of 30%, 20%, and 50%."; expected "Calculated amounts are INR 6,00,000, INR 4,00,000, and INR 10,00,000 respectively."; manual status: Pass.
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

test("Percentage calculation → payment QA_CC_Salary_Expense 20,00,000 → Department: R&D 30 %, Accounts 20 %, Store 50 % → amounts 6,00,000 / 4,00,000 / 10,00,000, pending 0",
  { tag: ['@TC_CCM_041', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_041', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Allocate 20,00,000 by 30 %, 20 % and 50 %', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, cc.AMOUNT);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', pct: 30 }, { centre: 'Accounts', pct: 20 }, { centre: 'Store', pct: 50 }]);
    });
    await test.step('2. Expected: 6,00,000, 4,00,000 and 10,00,000', async () => {
      const rows = await cc.allocRows(app);
      const st = await cc.allocState(app);
      halt(app);
      await app.screenshot('TC_CCM_041');
      await app.note(`rows: ${JSON.stringify(rows.map((r) => [r.centre, r.pct, r.amount]))}; ${st.text.slice(0, 120)}`);
      expect(rows.map((r) => [r.centre, r.amount])).toEqual([['R&D', 600000], ['Accounts', 400000], ['Store', 1000000]]);
      expect(st.pending, 'pending 0').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
