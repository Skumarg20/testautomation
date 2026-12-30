// TC_CCM_054: Allocating does not change the voucher amount   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_054 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify voucher total after allocation"; steps "Compare the voucher amount before and after adding allocations."; expected "Cost Centre allocation does not increase or decrease the voucher's accounting total."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 54,054.
// Destructive: saves one payment of 54,054 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Voucher total after allocation → payment QA_CC_Salary_Expense 54,054 → amount on the line 54,054 → Department R&D 30,000 / Store 24,054 and Zone East 54,054 → Submit → the line still 54,054 → F10 → the Payment Voucher List shows 54,054.00",
  { tag: ['@TC_CCM_054', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_054', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. The voucher amount before the allocation', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      await cc.paymentLine(app, cc.LEDGER_MANUAL, 54054, 0, false);
      const v = await cc.lineAmount(app, 0);
      halt(app);
      expect(v, 'line amount before').toBe(54054);
    });
    await test.step('2. Add the allocation and compare', async () => {
      await app.press('Enter', { target: cc.AMOUNT_CELL(0), note: 'Enter on the amount' });
      await app.sleep(2.5);
      halt(app);
      expect(await cc.allocOpen(app), 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 30000 }, { centre: 'Store', amount: 24054 }]);
      await cc.allocFill(app, cc.ZONE, [{ centre: 'East', amount: 54054 }]);
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const v = await cc.lineAmount(app, 0);
      halt(app);
      await app.screenshot('TC_CCM_054');
      expect(v, 'Expected: the line amount is unchanged after the allocation').toBe(54054);
    });
    await test.step('3. Saved, the voucher total is 54,054.00', async () => {
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const listed = await cc.paymentListed(app, cc.LEDGER_MANUAL, 54054);
      halt(app);
      await app.screenshot('TC_CCM_054_list');
      expect(listed, 'listed with 54,054.00').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
