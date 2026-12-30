// TC_CCM_040: An allocation total below or above the line amount is refused   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_040 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Validate allocation total"; steps "Enter allocations whose total is less than or greater than the applicable ledger amount."; expected "The system validates the discrepancy according to the configured allocation rules and prevents invalid posting when required."; manual status: Pass.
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

test("Allocation total → payment QA_CC_Salary_Expense 1,000 → Department R&D 400 → Submit refused (must add up to 1000.00, pending 600) → R&D 1,200 → Submit refused → R&D 1,000 → accepted",
  { tag: ['@TC_CCM_040', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_040', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Allocate less than the line amount (R&D 400 of 1,000)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 400 }]);
      const st = await cc.allocState(app);
      const sub = await cc.allocSubmit(app);
      halt(app);
      await app.screenshot('TC_CCM_040_less');
      await app.note(`less: pending ${st.pending}; ${sub.text.slice(0, 250)}`);
      expect(st.pending, 'pending 600').toBe(600);
      expect(sub.closed, 'Expected: refused (the popup stays)').toBe(false);
      expect(sub.text, 'says the amounts must add up to the line amount').toMatch(/must add up to 1,?000\.00/);
    });
    await test.step('2. Allocate more than the line amount (R&D 1,200)', async () => {
      await cc.allocSetRow(app, 0, { amount: 1200 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      await app.screenshot('TC_CCM_040_more');
      await app.note(`more: ${sub.text.slice(0, 250)}`);
      expect(sub.closed, 'Expected: refused (the popup stays)').toBe(false);
      expect(sub.text, 'says the amounts must add up to the line amount').toMatch(/must add up to 1,?000\.00/);
    });
    await test.step('3. The exact total is accepted (R&D 1,000)', async () => {
      await cc.allocSetRow(app, 0, { amount: 1000 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
