// TC_CCM_053: Debit equals credit for a payment with allocations   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_053 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify debit and credit balance"; steps "Save a valid Payment Voucher and review its accounting entries."; expected "Existing debit/credit balancing rules remain unaffected by Cost Centre allocations."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 53,053.
// Destructive: saves one payment of 53,053 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Debit and credit balance → balances of QA_CC_Salary_Expense and Cash noted → payment 53,053, Department R&D 53,053 → F10 → expense Dr +53,053 and Cash Cr 53,053: debit = credit",
  { tag: ['@TC_CCM_053', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_053', createsData: true });
  test.setTimeout(15 * 60_000);
  let b = { exp: 0, cash: 0 };
  try {
    await test.step('Precondition: ledger balances before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      b = { exp: await cc.ledgerBal(app, cc.LEDGER_MANUAL), cash: await cc.ledgerBal(app, cc.CASH) };
    });
    await test.step('1. Save a valid Payment Voucher with an allocation', async () => {
      await cc.payment(app, cc.LEDGER_MANUAL, 53053, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 53053 }] }]);
    });
    await test.step('2. Expected: its debit and credit balance', async () => {
      const a = { exp: await cc.ledgerBal(app, cc.LEDGER_MANUAL), cash: await cc.ledgerBal(app, cc.CASH) };
      const dr = Math.round((a.exp - b.exp) * 100) / 100;
      const cr = Math.round((b.cash - a.cash) * 100) / 100;
      await app.screenshot('TC_CCM_053');
      await app.note(`debit ${dr}, credit ${cr}`);
      expect(dr, 'expense debited 53,053').toBe(53053);
      expect(cr, 'cash credited the same 53,053').toBe(dr);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
