// TC_CCM_042: Amount and percentage of an allocation row stay consistent   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_042 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify amount-to-percentage consistency"; steps "Change an allocation amount and review its percentage, or vice versa."; expected "Amount and percentage remain consistent according to the UI's calculation rules."; manual status: Pass.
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

test("Amount and % consistency → payment QA_CC_Salary_Expense 20,00,000 → R&D amount 5,00,000 → its % shows 25 → R&D % 40 → its amount shows 8,00,000",
  { tag: ['@TC_CCM_042', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_042', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Change an allocation amount and review its percentage', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, cc.AMOUNT);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 500000 }]);
      const r = (await cc.allocRows(app))[0];
      halt(app);
      await app.note(`amount 5,00,000 -> ${r.pct} %`);
      expect(r.pct, '5,00,000 of 20,00,000 = 25 %').toBe(25);
    });
    await test.step('2. Change the percentage and review its amount', async () => {
      await cc.allocSetRow(app, 0, { pct: 40 });
      const r = (await cc.allocRows(app))[0];
      halt(app);
      await app.screenshot('TC_CCM_042');
      await app.note(`40 % -> ${r.amount}`);
      expect(r.amount, '40 % of 20,00,000 = 8,00,000').toBe(800000);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
