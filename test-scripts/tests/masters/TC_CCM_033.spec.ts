// TC_CCM_033: A Cost Centre ledger in a payment offers the allocation   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_033 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify allocation option for applicable ledger"; steps "Select a ledger with Cost Centre Applicable = Yes."; expected "The Cost Centre allocation option is available."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %).
// Destructive: none: the payment is typed and left unsaved (the ensure-steps make the QA data only when absent).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Allocation option for an applicable ledger → payment: Cash → QA_CC_Salary_Expense 1,000 → the line shows '% Allocate' in the Allocation column → Enter opens 'Cost Centre Allocation - QA_CC_Salary_Expense'",
  { tag: ['@TC_CCM_033', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_033', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Select the ledger with Cost Centre Applicable = Yes', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000, 0, false);
    });
    await test.step('2. Expected: the Cost Centre allocation option is available', async () => {
      const col = await cc.allocColumnShown(app);
      const cell = await cc.allocCell(app, 0);
      await app.press('Enter', { target: cc.AMOUNT_CELL(0), note: 'Enter on the amount' });
      await app.sleep(2.5);
      const t = await cc.windowsText(app);
      halt(app);
      await app.screenshot('TC_CCM_033');
      await app.note(`column ${col}; cell '${cell}'; window: ${t.slice(0, 150)}`);
      expect(col, 'the Allocation column is shown').toBe(true);
      expect(cell, "the line offers '% Allocate'").toMatch(/Allocate/);
      expect(t, 'Enter opens the Cost Centre Allocation popup').toContain(`Cost Centre Allocation - ${cc.LEDGER_MANUAL}`);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
