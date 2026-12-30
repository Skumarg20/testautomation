// TC_CCM_051: Department and Zone each reconcile to 20,00,000; the expense is 20,00,000, not 40,00,000   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_051 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify independent group totals"; steps "Review Department and Zone allocations for the same voucher."; expected "Each group reconciles independently; the totals are not combined into INR 40,00,000 of accounting expense."; manual status: Pass.
// Key test data (sheet section 10): Department R&D 6,00,000, Accounts 1,50,000, Support 3,00,000, Product Divisions 6,00,000,
// Store 3,50,000 = 20,00,000; Zone East / North / South / West 5,00,000 each = 20,00,000.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Independent group totals → closing balance of QA_CC_Salary_Expense noted → payment 20,00,000 with Department and Zone key-data splits → F10 → Department 20,00,000 and Zone 20,00,000 (API) → the ledger balance rose by 20,00,000 (not 40,00,000)",
  { tag: ['@TC_CCM_051', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_051', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  let before = 0;
  try {
    await test.step('Precondition: the expense balance before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      before = await cc.ledgerBal(app, cc.LEDGER_MANUAL);
      await app.note(`${cc.LEDGER_MANUAL} before: ${before}`);
    });
    await test.step('1. Save one voucher allocated to both groups', async () => {
      const s = await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }, { group: cc.ZONE, rows: cc.ZONE_ROWS }]);
      const by = cc.sumByGroup(await cc.apiVoucherAllocation(app, s.voucherLinkid));
      await app.note(`by group: ${JSON.stringify(by)}`);
      expect(by[ids[cc.DEPT]], 'Department reconciles to 20,00,000').toBe(cc.AMOUNT);
      expect(by[ids[cc.ZONE]], 'Zone reconciles to 20,00,000').toBe(cc.AMOUNT);
    });
    await test.step('2. Expected: the accounting expense is 20,00,000, not 40,00,000', async () => {
      const after = await cc.ledgerBal(app, cc.LEDGER_MANUAL);
      await app.screenshot('TC_CCM_051');
      await app.note(`${cc.LEDGER_MANUAL} after: ${after} (change ${after - before})`);
      expect(Math.round((after - before) * 100) / 100, 'the expense ledger rose by the voucher amount only').toBe(cc.AMOUNT);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
