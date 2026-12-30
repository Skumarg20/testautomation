// TC_CCM_052: Allocations add no accounting posting: the expense and cash ledgers move by the voucher amount only   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_052 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify no duplicate accounting posting"; steps "Save a voucher with multiple Cost Centre allocations and inspect the ledger entries."; expected "The original accounting posting remains unchanged; allocations add analytical detail only."; manual status: (none).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 52,052 (Department 3 rows, Zone 2 rows).
// Destructive: saves one payment of 52,052 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("No duplicate posting → balances of QA_CC_Salary_Expense and Cash noted → payment 52,052 with Department R&D 20,000 / Accounts 20,000 / Store 12,052 and Zone East 26,026 / West 26,026 → F10 → expense +52,052 and Cash -52,052 only (five allocation rows, one posting)",
  { tag: ['@TC_CCM_052', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_052', createsData: true });
  test.setTimeout(15 * 60_000);
  let b = { exp: 0, cash: 0 };
  try {
    await test.step('Precondition: ledger balances before', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      b = { exp: await cc.ledgerBal(app, cc.LEDGER_MANUAL), cash: await cc.ledgerBal(app, cc.CASH) };
      await app.note(`before: ${JSON.stringify(b)}`);
    });
    await test.step('1. Save a voucher with several allocations', async () => {
      const s = await cc.payment(app, cc.LEDGER_MANUAL, 52052, [
        { group: cc.DEPT, rows: [{ centre: 'R&D', amount: 20000 }, { centre: 'Accounts', amount: 20000 }, { centre: 'Store', amount: 12052 }] },
        { group: cc.ZONE, rows: [{ centre: 'East', amount: 26026 }, { centre: 'West', amount: 26026 }] }]);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      expect(items.length, 'five allocation rows').toBe(5);
    });
    await test.step('2. Expected: the ledger entries are the voucher amount once (allocations are analytical only)', async () => {
      const a = { exp: await cc.ledgerBal(app, cc.LEDGER_MANUAL), cash: await cc.ledgerBal(app, cc.CASH) };
      await app.screenshot('TC_CCM_052');
      await app.note(`after: ${JSON.stringify(a)}`);
      expect(Math.round((a.exp - b.exp) * 100) / 100, 'expense debited 52,052 once').toBe(52052);
      expect(Math.round((a.cash - b.cash) * 100) / 100, 'cash credited 52,052 once').toBe(-52052);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
