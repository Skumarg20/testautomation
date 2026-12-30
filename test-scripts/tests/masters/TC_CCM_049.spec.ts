// TC_CCM_049: Department group allocations of a 20,00,000 payment total 20,00,000   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_049 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Allocate across Department group"; steps "Allocate INR 20,00,000 across R&D, Accounts, Support, and Store."; expected "The Department group allocations total INR 20,00,000."; manual status: Pass.
// Key test data (sheet section 10): Department R&D 6,00,000, Accounts 1,50,000, Support 3,00,000, Product Divisions 6,00,000,
// Store 3,50,000 = 20,00,000; Zone East / North / South / West 5,00,000 each = 20,00,000.
// The key data also carries Product Divisions (6,00,000); it is used so the five rows total 20,00,000.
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

test("Department allocation → payment QA_CC_Salary_Expense 20,00,000 → Department: R&D 6,00,000, Accounts 1,50,000, Support 3,00,000, Product Divisions 6,00,000, Store 3,50,000 → Allocated 20,00,000, Pending 0 → Submit → F10 → saved rows total 20,00,000",
  { tag: ['@TC_CCM_049', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_049', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Allocate 20,00,000 across the Department centres', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, cc.AMOUNT);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, cc.DEPT_ROWS);
      const st = await cc.allocState(app);
      halt(app);
      await app.screenshot('TC_CCM_049');
      await app.note(`Department: allocated ${st.allocated}, pending ${st.pending}`);
      expect(st.allocated, 'Department allocated 20,00,000').toBe(cc.AMOUNT);
      expect(st.pending, 'pending 0').toBe(0);
    });
    await test.step('2. Expected: the saved Department allocations total 20,00,000', async () => {
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const by = cc.sumByGroup(await cc.apiVoucherAllocation(app, s.voucherLinkid));
      expect(by[ids[cc.DEPT]], 'Department total').toBe(cc.AMOUNT);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
