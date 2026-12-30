// TC_CCM_056: After one voucher overrides the defaults, the next voucher still gets the ledger defaults   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_056 (6. Multiple Cost Centre Groups).
// Sheet: scenario "Verify ledger-level defaults remain unchanged"; steps "Override default percentages for one voucher and create another voucher."; expected "The next voucher uses the saved ledger defaults unless the defaults were explicitly changed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,00,000 with R&D 40 % / Store 7.5 %.
// Destructive: saves one payment of 1,00,000 (kept); the second payment is left unsaved.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Ledger defaults unchanged → payment QA_CC_Salary_Prealloc 1,00,000: R&D 40 %, Store 7.5 % → F10 → new payment QA_CC_Salary_Prealloc 1,00,000 → the popup shows the defaults R&D 30 %, Accounts 7.5 %, Support 15 %, Product Divisions 30 %, Store 17.5 %",
  { tag: ['@TC_CCM_056', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_056', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Override the default percentages for one voucher and save it', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_PRE, 100000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      await cc.allocSetRow(app, rows.findIndex((r) => r.centre === 'R&D'), { pct: 40 });
      await cc.allocSetRow(app, rows.findIndex((r) => r.centre === 'Store'), { pct: 7.5 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
    });
    await test.step('2. Create another voucher: it uses the saved ledger defaults', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_PRE, 100000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      halt(app);
      await app.screenshot('TC_CCM_056');
      await app.note(`next voucher: ${JSON.stringify(rows.map((r) => [r.centre, r.pct]))}`);
      expect(rows.map((r) => [r.centre, r.pct]).sort()).toEqual(cc.DEPT_CENTRES.map((c, i) => [c, cc.DEPT_PCTS[i]]).sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
