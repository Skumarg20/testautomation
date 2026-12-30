// TC_CCM_037: Changing the preallocated split in one voucher does not change the ledger's defaults   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_037 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Edit default allocation"; steps "Modify the preallocated percentages or amounts for the current voucher."; expected "Transaction-specific allocation changes are applied without unintentionally changing ledger defaults."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,00,000.
// Destructive: saves one payment of 1,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Edit default allocation → payment QA_CC_Salary_Prealloc 1,00,000 → popup with defaults → R&D 40 %, Store 7.5 % → Submit → F10 → the voucher is saved with 40 / 7.5 % → the ledger defaults are still 30 / 17.5 % (API)",
  { tag: ['@TC_CCM_037', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_037', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Modify the preallocated percentages for this voucher', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_PRE, 100000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      const ri = rows.findIndex((r) => r.centre === 'R&D');
      const si = rows.findIndex((r) => r.centre === 'Store');
      await cc.allocSetRow(app, ri, { pct: 40 });
      await cc.allocSetRow(app, si, { pct: 7.5 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `the changed split is accepted (${sub.text})`).toBe(true);
    });
    await test.step('2. Save the voucher: the change applies to it', async () => {
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      await app.note(`voucher allocation: ${JSON.stringify(items.map((i) => [i.costCentreLinkid, i.amountpercent, i.amount]))}`);
      expect(items.find((i) => i.costCentreLinkid === ids['R&D'])?.amount, 'R&D 40 % = 40,000 in the voucher').toBe(40000);
      expect(items.find((i) => i.costCentreLinkid === ids['Store'])?.amount, 'Store 7.5 % = 7,500 in the voucher').toBe(7500);
    });
    await test.step('3. Expected: the ledger defaults are unchanged', async () => {
      const cfg = (await cc.apiLedgerConfig(app, [ids[cc.LEDGER_PRE]]))[0];
      const per = (c: string) => cfg.defaults.find((d) => d.costCentreLinkid === ids[c])?.allocationPer;
      await app.screenshot('TC_CCM_037');
      expect(per('R&D'), 'R&D default still 30 %').toBe(30);
      expect(per('Store'), 'Store default still 17.5 %').toBe(17.5);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
