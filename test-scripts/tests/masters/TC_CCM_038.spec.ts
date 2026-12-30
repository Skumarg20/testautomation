// TC_CCM_038: Manual allocation without defaults is entered and saved   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_038 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Manual allocation without defaults"; steps "Select a ledger with Preallocate = No and manually assign amounts."; expected "Manual allocation can be entered and saved."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,000.
// Destructive: saves one payment of 1,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Manual allocation → payment QA_CC_Salary_Expense 1,000 → popup empty → Department: R&D 700, Accounts 300 → Submit → F10 → saved with R&D 700 and Accounts 300 (API)",
  { tag: ['@TC_CCM_038', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_038', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Select the ledger with Preallocate = No and assign amounts by hand', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      expect(Object.values(await cc.allocToggles(app)).some((v) => v), 'no defaults: no group switched on').toBe(false);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 700 }, { centre: 'Accounts', amount: 300 }]);
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
    });
    await test.step('2. Expected: the manual allocation is saved', async () => {
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      await app.screenshot('TC_CCM_038');
      expect(items.map((i) => [i.costCentreLinkid, i.amount]).sort()).toEqual([[ids['R&D'], 700], [ids['Accounts'], 300]].sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
